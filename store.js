/**
 * AtharStore — Repository-style data layer for "أثَر (Athar)"
 * Uses IndexedDB for large persistent photo storage (mobile/PC gallery uploads),
 * with automatic localStorage fallback. Clean async interface ready for a future
 * backend API (e.g., Supabase / Firebase / REST).
 */

const AtharStore = (() => {
  const DB_NAME = 'athar_catalog_db';
  const DB_VERSION = 1;
  const STORE_CATEGORIES = 'categories';
  const STORE_PRODUCTS = 'products';
  const STORE_META = 'meta';
  const FALLBACK_KEY = 'athar_catalog_fallback_v1';
  const DEFAULT_PIN = '1234';

  const DEFAULT_CATEGORIES = [
    { id: 'cat-watches', name: 'ساعات فاخرة', order: 0 },
    { id: 'cat-occasions', name: 'بوكسات مناسبات', order: 1 },
    { id: 'cat-custom', name: 'هدايا مخصصة', order: 2 }
  ];

  const DEFAULT_PRODUCTS = [
    {
      id: 'prod-watch-women',
      title: 'بوكس ساعة نسائية بتغليف فحمي',
      categoryId: 'cat-watches',
      price: '1,450 ج.م',
      description: 'ساعة نسائية مينيمال بميناء عاجي وإطار ذهبي مطفي داخل بوكس فحمي مخملي مبطّن بلمسات شامبين.',
      image: 'assets/watch-women.jpg',
      featured: true,
      order: 0
    },
    {
      id: 'prod-watch-men',
      title: 'ساعة كرونوغراف رجالية فاخرة',
      categoryId: 'cat-watches',
      price: '1,850 ج.م',
      description: 'ساعة سوداء مطفية بعقارب ذهبية أنيقة مع علبة عرض فاخرة وشريطة ساتان شامبين جاهزة للإهداء.',
      image: 'assets/watch-men.jpg',
      featured: false,
      order: 1
    },
    {
      id: 'prod-occasion-evening',
      title: 'بوكس الأمسية الهادئة',
      categoryId: 'cat-occasions',
      price: '980 ج.م',
      description: 'تشكيلة دافئة تضم شمعة سيراميك عاجية معطرة، موزع روائح عنبري، وأغصان طبيعية مجففة داخل بوكس فحمي.',
      image: 'assets/occasion-box.jpg',
      featured: true,
      order: 2
    },
    {
      id: 'prod-perfume-oud',
      title: 'عطر عود فاخر بصندوق خاص',
      categoryId: 'cat-occasions',
      price: '1,250 ج.م',
      description: 'زجاجة عطر عود مصقولة بغطاء ذهبي مصقول داخل صندوق صلب مفصل خصيصاً لحماية الزجاجة وإبراز فخامتها.',
      image: 'assets/perfume-box.jpg',
      featured: false,
      order: 3
    },
    {
      id: 'prod-custom-card',
      title: 'بوكس إهداء خاص مع كارت مخصص',
      categoryId: 'cat-custom',
      price: 'تواصل للسعر',
      description: 'تخصيص كامل لرسالة الإهداء على ورق قطني عاجي مختوم بالشمع الذهبي مع بوكس فحمي باسم المهدى إليه.',
      image: 'assets/custom-card.jpg',
      featured: true,
      order: 4
    },
    {
      id: 'prod-classic-box',
      title: 'بوكس أثَر الكلاسيكي الجاهز',
      categoryId: 'cat-custom',
      price: '750 ج.م',
      description: 'صندوق أثَر الأيقوني بلون الفحم المطفي وشريطة الساتان الذهبية، يُنسق حسب ميزانيتك والمناسبة.',
      image: 'assets/classic-box-detail.jpg',
      featured: false,
      order: 5
    }
  ];

  let dbPromise = null;
  let storageMode = 'indexeddb';

  function cloneDefaults() {
    return {
      categories: DEFAULT_CATEGORIES.map(c => ({ ...c })),
      products: DEFAULT_PRODUCTS.map(p => ({ ...p })),
      meta: {
        initialized: true,
        pinEnabled: true,
        pin: DEFAULT_PIN
      }
    };
  }

  function uid(prefix) {
    return `${prefix}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 7)}`;
  }

  function openDB() {
    if (dbPromise) return dbPromise;
    dbPromise = new Promise((resolve, reject) => {
      if (!('indexedDB' in window)) {
        storageMode = 'localstorage';
        return reject(new Error('IndexedDB unavailable'));
      }
      try {
        const req = indexedDB.open(DB_NAME, DB_VERSION);
        req.onupgradeneeded = (event) => {
          const db = event.target.result;
          if (!db.objectStoreNames.contains(STORE_CATEGORIES)) {
            db.createObjectStore(STORE_CATEGORIES, { keyPath: 'id' });
          }
          if (!db.objectStoreNames.contains(STORE_PRODUCTS)) {
            db.createObjectStore(STORE_PRODUCTS, { keyPath: 'id' });
          }
          if (!db.objectStoreNames.contains(STORE_META)) {
            db.createObjectStore(STORE_META, { keyPath: 'key' });
          }
        };
        req.onsuccess = () => resolve(req.result);
        req.onerror = () => {
          storageMode = 'localstorage';
          reject(req.error);
        };
      } catch (err) {
        storageMode = 'localstorage';
        reject(err);
      }
    });
    return dbPromise;
  }

  function readFallback() {
    try {
      const raw = localStorage.getItem(FALLBACK_KEY);
      if (!raw) {
        const initial = cloneDefaults();
        localStorage.setItem(FALLBACK_KEY, JSON.stringify(initial));
        return initial;
      }
      return JSON.parse(raw);
    } catch {
      return cloneDefaults();
    }
  }

  function writeFallback(data) {
    try {
      localStorage.setItem(FALLBACK_KEY, JSON.stringify(data));
    } catch {
      /* ignore quota error in fallback */
    }
  }

  function idbGetAll(db, storeName) {
    return new Promise((resolve, reject) => {
      const tx = db.transaction(storeName, 'readonly');
      const req = tx.objectStore(storeName).getAll();
      req.onsuccess = () => resolve(req.result || []);
      req.onerror = () => reject(req.error);
    });
  }

  function idbGet(db, storeName, key) {
    return new Promise((resolve, reject) => {
      const tx = db.transaction(storeName, 'readonly');
      const req = tx.objectStore(storeName).get(key);
      req.onsuccess = () => resolve(req.result);
      req.onerror = () => reject(req.error);
    });
  }

  function idbPut(db, storeName, value) {
    return new Promise((resolve, reject) => {
      const tx = db.transaction(storeName, 'readwrite');
      const req = tx.objectStore(storeName).put(value);
      req.onsuccess = () => resolve(req.result);
      req.onerror = () => reject(req.error);
    });
  }

  function idbDelete(db, storeName, key) {
    return new Promise((resolve, reject) => {
      const tx = db.transaction(storeName, 'readwrite');
      const req = tx.objectStore(storeName).delete(key);
      req.onsuccess = () => resolve();
      req.onerror = () => reject(req.error);
    });
  }

  function idbClear(db, storeName) {
    return new Promise((resolve, reject) => {
      const tx = db.transaction(storeName, 'readwrite');
      const req = tx.objectStore(storeName).clear();
      req.onsuccess = () => resolve();
      req.onerror = () => reject(req.error);
    });
  }

  async function init() {
    try {
      const db = await openDB();
      const initFlag = await idbGet(db, STORE_META, 'initialized');
      if (!initFlag) {
        const defaults = cloneDefaults();
        for (const cat of defaults.categories) {
          await idbPut(db, STORE_CATEGORIES, cat);
        }
        for (const prod of defaults.products) {
          await idbPut(db, STORE_PRODUCTS, prod);
        }
        await idbPut(db, STORE_META, { key: 'initialized', value: true });
        await idbPut(db, STORE_META, { key: 'pinEnabled', value: true });
        await idbPut(db, STORE_META, { key: 'pin', value: DEFAULT_PIN });
      }
      storageMode = 'indexeddb';
    } catch {
      storageMode = 'localstorage';
      readFallback();
    }
    return getState();
  }

  async function getState() {
    try {
      const db = await openDB();
      const [categories, products, pinEnabledRec, pinRec] = await Promise.all([
        idbGetAll(db, STORE_CATEGORIES),
        idbGetAll(db, STORE_PRODUCTS),
        idbGet(db, STORE_META, 'pinEnabled'),
        idbGet(db, STORE_META, 'pin')
      ]);
      categories.sort((a, b) => (a.order ?? 0) - (b.order ?? 0));
      products.sort((a, b) => (a.order ?? 0) - (b.order ?? 0));
      return {
        categories,
        products,
        settings: {
          pinEnabled: pinEnabledRec ? Boolean(pinEnabledRec.value) : true,
          pin: pinRec ? String(pinRec.value) : DEFAULT_PIN
        },
        storageMode: 'IndexedDB'
      };
    } catch {
      const data = readFallback();
      data.categories.sort((a, b) => (a.order ?? 0) - (b.order ?? 0));
      data.products.sort((a, b) => (a.order ?? 0) - (b.order ?? 0));
      return {
        categories: data.categories,
        products: data.products,
        settings: {
          pinEnabled: data.meta?.pinEnabled ?? true,
          pin: data.meta?.pin ?? DEFAULT_PIN
        },
        storageMode: 'LocalStorage'
      };
    }
  }

  async function saveCategory(cat) {
    const state = await getState();
    const record = cat.id
      ? { ...cat }
      : { id: uid('cat'), name: cat.name.trim(), order: state.categories.length };

    try {
      const db = await openDB();
      await idbPut(db, STORE_CATEGORIES, record);
    } catch {
      const data = readFallback();
      const idx = data.categories.findIndex(c => c.id === record.id);
      if (idx >= 0) data.categories[idx] = record;
      else data.categories.push(record);
      writeFallback(data);
    }
    return record;
  }

  async function deleteCategory(id) {
    try {
      const db = await openDB();
      await idbDelete(db, STORE_CATEGORIES, id);
      const products = await idbGetAll(db, STORE_PRODUCTS);
      for (const p of products) {
        if (p.categoryId === id) {
          p.categoryId = '';
          await idbPut(db, STORE_PRODUCTS, p);
        }
      }
    } catch {
      const data = readFallback();
      data.categories = data.categories.filter(c => c.id !== id);
      data.products = data.products.map(p => p.categoryId === id ? { ...p, categoryId: '' } : p);
      writeFallback(data);
    }
  }

  async function moveCategory(id, direction) {
    const state = await getState();
    const list = state.categories;
    const idx = list.findIndex(c => c.id === id);
    const swapIdx = direction === 'up' ? idx - 1 : idx + 1;
    if (idx < 0 || swapIdx < 0 || swapIdx >= list.length) return;
    [list[idx], list[swapIdx]] = [list[swapIdx], list[idx]];
    list.forEach((c, i) => { c.order = i; });
    try {
      const db = await openDB();
      for (const c of list) await idbPut(db, STORE_CATEGORIES, c);
    } catch {
      const data = readFallback();
      data.categories = list;
      writeFallback(data);
    }
  }

  async function saveProduct(prod) {
    const state = await getState();
    const record = prod.id
      ? { ...prod }
      : {
          id: uid('prod'),
          title: prod.title.trim(),
          categoryId: prod.categoryId,
          price: prod.price.trim() || 'تواصل للسعر',
          description: prod.description.trim(),
          image: prod.image,
          featured: Boolean(prod.featured),
          order: state.products.length
        };

    try {
      const db = await openDB();
      await idbPut(db, STORE_PRODUCTS, record);
    } catch {
      const data = readFallback();
      const idx = data.products.findIndex(p => p.id === record.id);
      if (idx >= 0) data.products[idx] = record;
      else data.products.push(record);
      writeFallback(data);
    }
    return record;
  }

  async function deleteProduct(id) {
    try {
      const db = await openDB();
      await idbDelete(db, STORE_PRODUCTS, id);
    } catch {
      const data = readFallback();
      data.products = data.products.filter(p => p.id !== id);
      writeFallback(data);
    }
  }

  async function moveProduct(id, direction) {
    const state = await getState();
    const list = state.products;
    const idx = list.findIndex(p => p.id === id);
    const swapIdx = direction === 'up' ? idx - 1 : idx + 1;
    if (idx < 0 || swapIdx < 0 || swapIdx >= list.length) return;
    [list[idx], list[swapIdx]] = [list[swapIdx], list[idx]];
    list.forEach((p, i) => { p.order = i; });
    try {
      const db = await openDB();
      for (const p of list) await idbPut(db, STORE_PRODUCTS, p);
    } catch {
      const data = readFallback();
      data.products = list;
      writeFallback(data);
    }
  }

  async function updateSettings({ pinEnabled, pin }) {
    try {
      const db = await openDB();
      if (typeof pinEnabled === 'boolean') {
        await idbPut(db, STORE_META, { key: 'pinEnabled', value: pinEnabled });
      }
      if (typeof pin === 'string' && pin.trim().length > 0) {
        await idbPut(db, STORE_META, { key: 'pin', value: pin.trim() });
      }
    } catch {
      const data = readFallback();
      data.meta = data.meta || {};
      if (typeof pinEnabled === 'boolean') data.meta.pinEnabled = pinEnabled;
      if (typeof pin === 'string' && pin.trim().length > 0) data.meta.pin = pin.trim();
      writeFallback(data);
    }
  }

  async function exportJSON() {
    const state = await getState();
    return JSON.stringify({
      brand: 'Athar Gifts',
      exportedAt: new Date().toISOString(),
      categories: state.categories,
      products: state.products
    }, null, 2);
  }

  async function importJSON(jsonText) {
    const parsed = JSON.parse(jsonText);
    if (!Array.isArray(parsed.categories) || !Array.isArray(parsed.products)) {
      throw new Error('صيغة الملف غير صحيحة');
    }
    try {
      const db = await openDB();
      await idbClear(db, STORE_CATEGORIES);
      await idbClear(db, STORE_PRODUCTS);
      for (const [i, c] of parsed.categories.entries()) {
        await idbPut(db, STORE_CATEGORIES, { id: c.id || uid('cat'), name: String(c.name || ''), order: c.order ?? i });
      }
      for (const [i, p] of parsed.products.entries()) {
        await idbPut(db, STORE_PRODUCTS, {
          id: p.id || uid('prod'),
          title: String(p.title || ''),
          categoryId: p.categoryId || '',
          price: String(p.price || 'تواصل للسعر'),
          description: String(p.description || ''),
          image: String(p.image || ''),
          featured: Boolean(p.featured),
          order: p.order ?? i
        });
      }
    } catch {
      const data = readFallback();
      data.categories = parsed.categories;
      data.products = parsed.products;
      writeFallback(data);
    }
  }

  async function resetToDefaults() {
    const defaults = cloneDefaults();
    try {
      const db = await openDB();
      await idbClear(db, STORE_CATEGORIES);
      await idbClear(db, STORE_PRODUCTS);
      for (const c of defaults.categories) await idbPut(db, STORE_CATEGORIES, c);
      for (const p of defaults.products) await idbPut(db, STORE_PRODUCTS, p);
    } catch {
      const data = readFallback();
      data.categories = defaults.categories;
      data.products = defaults.products;
      writeFallback(data);
    }
  }

  /** Resize & compress uploaded gallery images on the client for fast persistent storage */
  function compressImageFile(file, maxWidth = 1100, quality = 0.84) {
    return new Promise((resolve, reject) => {
      if (!file || !file.type.startsWith('image/')) {
        return reject(new Error('يرجى اختيار ملف صورة صالح'));
      }
      const reader = new FileReader();
      reader.onerror = () => reject(new Error('تعذر قراءة الصورة'));
      reader.onload = (e) => {
        const img = new Image();
        img.onerror = () => reject(new Error('تعذر تحميل الصورة'));
        img.onload = () => {
          const scale = Math.min(1, maxWidth / img.width);
          const canvas = document.createElement('canvas');
          canvas.width = Math.round(img.width * scale);
          canvas.height = Math.round(img.height * scale);
          const ctx = canvas.getContext('2d');
          ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
          resolve(canvas.toDataURL('image/jpeg', quality));
        };
        img.src = e.target.result;
      };
      reader.readAsDataURL(file);
    });
  }

  return {
    init,
    getState,
    saveCategory,
    deleteCategory,
    moveCategory,
    saveProduct,
    deleteProduct,
    moveProduct,
    updateSettings,
    exportJSON,
    importJSON,
    resetToDefaults,
    compressImageFile,
    getStorageMode: () => storageMode
  };
})();
