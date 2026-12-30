/**
 * أثَر (Athar) — Storefront & Admin Management Controller
 */

(() => {
  const WHATSAPP_NUMBER = '201031513161';

  const PACKAGES = [
    {
      id: 'pkg-luxury',
      name: 'باقة أثَر الفاخرة',
      en: 'Luxury Box',
      price: '2,200 ج.م',
      tag: 'الأكثر طلباً',
      featured: true,
      image: 'assets/watch-women.jpg',
      items: [
        'ساعة فاخرة بتصميم مينيمال راقٍ',
        'بوكس فحمي مخملي بشريطة شامبين',
        'كارت إهداء قطني مختوم بالشمع الذهبي',
        'تخصيص الاسم وتغليف جاهز للتقديم'
      ]
    },
    {
      id: 'pkg-occasion',
      name: 'باقة المناسبة الخاصة',
      en: 'Special Occasion Box',
      price: '1,350 ج.م',
      tag: 'لمسة دافئة',
      featured: false,
      image: 'assets/occasion-box.jpg',
      items: [
        'شمعة سيراميك عاجية معطرة يدوياً',
        'موزع روائح زجاجي عنبري فاخر',
        'تنسيق زهور مجففة طبيعية وكارت مخصص',
        'توصيل آمن ومغلف لباب البيت'
      ]
    },
    {
      id: 'pkg-quick',
      name: 'باقة لمسة سريعة',
      en: 'Quick Gift Box',
      price: '750 ج.م',
      tag: 'تجهيز سريع',
      featured: false,
      image: 'assets/classic-box-detail.jpg',
      items: [
        'بوكس أثَر الكلاسيكي باللون الفحمي',
        'تنسيق هدية أنيقة حسب اختيارك',
        'شريطة ساتان ذهبية وكارت تهنئة',
        'مناسبة للمفاجآت والهدايا الفورية'
      ]
    }
  ];

  const ICONS = {
    whatsapp: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M21 11.5a8.38 8.38 0 0 1-.9 3.8 8.5 8.5 0 0 1-7.6 4.7 8.38 8.38 0 0 1-3.8-.9L3 21l1.9-5.7a8.38 8.38 0 0 1-.9-3.8 8.5 8.5 0 0 1 4.7-7.6 8.38 8.38 0 0 1 3.8-.9h.5a8.48 8.48 0 0 1 8 8v.5z"/></svg>`,
    zoom: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="11" cy="11" r="7"/><path d="M21 21l-4.35-4.35"/><path d="M11 8v6M8 11h6"/></svg>`,
    up: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M18 15l-6-6-6 6"/></svg>`,
    down: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M6 9l6 6 6-6"/></svg>`,
    edit: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 20h9"/><path d="M16.5 3.5a2.121 2.121 0 0 1 3 3L7 19l-4 1 1-4L16.5 3.5z"/></svg>`,
    trash: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><polyline points="3 6 5 6 21 6"/><path d="M19 6l-1 14a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2L5 6"/><path d="M10 11v6M14 11v6"/><path d="M9 6V4a1 1 0 0 1 1-1h4a1 1 0 0 1 1 1v2"/></svg>`
  };

  let state = {
    categories: [],
    products: [],
    settings: { pinEnabled: true, pin: '1234' },
    storageMode: 'IndexedDB'
  };

  let activeFilter = 'all';
  let adminUnlocked = false;
  let editingProductId = null;
  let pendingImageData = '';
  let editingCategoryId = null;
  let confirmDeleteProductId = null;
  let confirmDeleteCategoryId = null;

  /* Helpers */
  function escapeHTML(str) {
    return String(str ?? '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  function waLink(message) {
    const base = `https://wa.me/${WHATSAPP_NUMBER}`;
    if (!message) return base;
    return `${base}?text=${encodeURIComponent(message)}`;
  }

  function categoryNameById(id) {
    const found = state.categories.find(c => c.id === id);
    return found ? found.name : 'هدايا أثَر';
  }

  function toast(message) {
    const container = document.getElementById('toastContainer');
    if (!container) return;
    const el = document.createElement('div');
    el.className = 'toast';
    el.textContent = message;
    container.appendChild(el);
    setTimeout(() => {
      el.style.opacity = '0';
      el.style.transform = 'translateX(-12px)';
      el.style.transition = 'all 0.25s ease';
      setTimeout(() => el.remove(), 260);
    }, 2800);
  }

  /* Storefront Rendering */
  function renderFilters() {
    const bar = document.getElementById('filterBar');
    if (!bar) return;

    const tabs = [
      { id: 'all', name: 'الكل', count: state.products.length },
      ...state.categories.map(cat => ({
        id: cat.id,
        name: cat.name,
        count: state.products.filter(p => p.categoryId === cat.id).length
      }))
    ];

    if (activeFilter !== 'all' && !state.categories.some(c => c.id === activeFilter)) {
      activeFilter = 'all';
    }

    bar.innerHTML = tabs.map(t => `
      <button type="button"
        class="filter-tab ${activeFilter === t.id ? 'active' : ''}"
        data-filter="${escapeHTML(t.id)}"
        role="tab"
        aria-selected="${activeFilter === t.id}">
        ${escapeHTML(t.name)}<span class="tab-count">${t.count}</span>
      </button>
    `).join('');

    bar.querySelectorAll('.filter-tab').forEach(btn => {
      btn.addEventListener('click', () => {
        activeFilter = btn.dataset.filter;
        renderFilters();
        renderProducts();
      });
    });
  }

  function renderProducts() {
    const grid = document.getElementById('productGrid');
    if (!grid) return;

    const filtered = activeFilter === 'all'
      ? state.products
      : state.products.filter(p => p.categoryId === activeFilter);

    if (filtered.length === 0) {
      grid.innerHTML = `
        <div class="empty-state">
          <p>لا توجد هدايا مضافة في هذا القسم حالياً.</p>
          <button type="button" class="btn btn-outline btn-sm" id="resetFilterBtn">عرض جميع الهدايا</button>
        </div>
      `;
      const resetBtn = document.getElementById('resetFilterBtn');
      if (resetBtn) {
        resetBtn.addEventListener('click', () => {
          activeFilter = 'all';
          renderFilters();
          renderProducts();
        });
      }
      return;
    }

    grid.innerHTML = filtered.map(prod => {
      const catName = categoryNameById(prod.categoryId);
      const isContactPrice = !prod.price || prod.price.trim() === '' || prod.price.trim() === 'تواصل للسعر';
      const displayPrice = isContactPrice ? 'تواصل للسعر' : prod.price;
      const msg = `مرحباً أثَر، أرغب في طلب الهدية التالية:\n- اسم الهدية: ${prod.title}\n- السعر: ${displayPrice}\nأرجو مشاركتي تفاصيل التخصيص والشحن.`;

      return `
        <article class="product-card reveal visible">
          <div class="product-media" data-lightbox="${escapeHTML(prod.id)}" tabindex="0" role="button" aria-label="تكبير صورة ${escapeHTML(prod.title)}">
            <img src="${escapeHTML(prod.image || 'assets/classic-box-detail.jpg')}" alt="${escapeHTML(prod.title)}" loading="lazy" />
            ${prod.featured ? '<span class="product-badge">مختار</span>' : ''}
            <span class="zoom-hint" aria-hidden="true">${ICONS.zoom}</span>
          </div>
          <div class="product-body">
            <div class="product-meta">
              <span class="product-category">${escapeHTML(catName)}</span>
              <span class="product-price ${isContactPrice ? 'contact' : ''}">${escapeHTML(displayPrice)}</span>
            </div>
            <h3 class="product-title">${escapeHTML(prod.title)}</h3>
            <p class="product-desc">${escapeHTML(prod.description || '')}</p>
            <a href="${waLink(msg)}" target="_blank" rel="noopener noreferrer" class="btn btn-outline product-order-btn">
              ${ICONS.whatsapp}
              <span>اطلب هذه الهدية</span>
            </a>
          </div>
        </article>
      `;
    }).join('');

    grid.querySelectorAll('[data-lightbox]').forEach(el => {
      const open = () => openLightbox(el.dataset.lightbox);
      el.addEventListener('click', open);
      el.addEventListener('keydown', (e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          open();
        }
      });
    });
  }

  function renderPackages() {
    const grid = document.getElementById('packagesGrid');
    if (!grid) return;

    grid.innerHTML = PACKAGES.map(pkg => {
      const msg = `مرحباً أثَر، أرغب في طلب "${pkg.name}" (${pkg.price}). أرجو التواصل لتحديد تفاصيل التغليف والكارت.`;
      return `
        <article class="package-card ${pkg.featured ? 'featured' : ''} reveal">
          <div class="package-image">
            <img src="${escapeHTML(pkg.image)}" alt="${escapeHTML(pkg.name)}" loading="lazy" />
            <span class="package-tag">${escapeHTML(pkg.tag)}</span>
          </div>
          <div class="package-body">
            <h3 class="package-name">${escapeHTML(pkg.name)}</h3>
            <p class="package-en">${escapeHTML(pkg.en)}</p>
            <ul class="package-list">
              ${pkg.items.map(item => `<li>${escapeHTML(item)}</li>`).join('')}
            </ul>
            <div class="package-price-row">
              <span class="package-price-label">السعر</span>
              <span class="package-price">${escapeHTML(pkg.price)}</span>
            </div>
            <a href="${waLink(msg)}" target="_blank" rel="noopener noreferrer" class="btn ${pkg.featured ? 'btn-gold' : 'btn-primary'}">
              ${ICONS.whatsapp}
              <span>اطلب هذه الباقة</span>
            </a>
          </div>
        </article>
      `;
    }).join('');
  }

  /* Lightbox */
  function openLightbox(productId) {
    const prod = state.products.find(p => p.id === productId);
    if (!prod) return;

    const lb = document.getElementById('lightbox');
    const displayPrice = prod.price && prod.price.trim() ? prod.price : 'تواصل للسعر';
    const msg = `مرحباً أثَر، أرغب في طلب الهدية التالية:\n- اسم الهدية: ${prod.title}\n- السعر: ${displayPrice}\nأرجو مشاركتي تفاصيل التخصيص والشحن.`;

    document.getElementById('lightboxImg').src = prod.image || 'assets/classic-box-detail.jpg';
    document.getElementById('lightboxImg').alt = prod.title;
    document.getElementById('lightboxCat').textContent = categoryNameById(prod.categoryId);
    document.getElementById('lightboxTitle').textContent = prod.title;
    document.getElementById('lightboxPrice').textContent = displayPrice;
    document.getElementById('lightboxDesc').textContent = prod.description || 'هدية منتقاة بعناية بتغليف أثَر الفاخر.';
    document.getElementById('lightboxOrderBtn').href = waLink(msg);

    lb.classList.add('open');
    document.body.classList.add('modal-open');
  }

  function closeLightbox() {
    const lb = document.getElementById('lightbox');
    if (lb) lb.classList.remove('open');
    if (!document.getElementById('adminOverlay')?.classList.contains('open')) {
      document.body.classList.remove('modal-open');
    }
  }

  /* Admin Panel */
  function openAdmin() {
    const overlay = document.getElementById('adminOverlay');
    if (!overlay) return;
    overlay.classList.add('open');
    document.body.classList.add('modal-open');

    const mustLock = state.settings.pinEnabled && !adminUnlocked;
    document.getElementById('adminPinGate').style.display = mustLock ? 'block' : 'none';
    document.getElementById('adminWorkspace').style.display = mustLock ? 'none' : 'flex';
    document.getElementById('adminWorkspace').style.flexDirection = 'column';
    document.getElementById('adminWorkspace').style.flex = '1';
    document.getElementById('adminWorkspace').style.minHeight = '0';

    if (mustLock) {
      document.getElementById('pinError').textContent = '';
      document.getElementById('adminPinInput').value = '';
      setTimeout(() => document.getElementById('adminPinInput')?.focus(), 80);
    } else {
      renderAdminAll();
    }
  }

  function closeAdmin() {
    document.getElementById('adminOverlay')?.classList.remove('open');
    document.body.classList.remove('modal-open');
    confirmDeleteProductId = null;
    confirmDeleteCategoryId = null;
  }

  function renderAdminAll() {
    renderAdminCategorySelect();
    renderAdminProductsList();
    renderAdminCategoriesList();
    renderAdminSettings();
  }

  function renderAdminCategorySelect() {
    const sel = document.getElementById('prodCategory');
    if (!sel) return;
    const prev = sel.value;
    sel.innerHTML = state.categories.length
      ? state.categories.map(c => `<option value="${escapeHTML(c.id)}">${escapeHTML(c.name)}</option>`).join('')
      : `<option value="">بدون قسم</option>`;
    if (prev && state.categories.some(c => c.id === prev)) {
      sel.value = prev;
    }
  }

  function resetProductForm() {
    editingProductId = null;
    pendingImageData = '';
    document.getElementById('productForm')?.reset();
    document.getElementById('productFormTitle').textContent = 'إضافة هدية جديدة';
    document.getElementById('prodSubmitBtn').textContent = 'حفظ الهدية';
    document.getElementById('prodCancelBtn').style.display = 'none';
    document.getElementById('prodContactPrice').checked = false;
    document.getElementById('prodPrice').disabled = false;
    const prev = document.getElementById('uploadPreview');
    prev.src = '';
    prev.classList.remove('has-image');
    document.getElementById('uploadPlaceholder').style.display = 'block';
  }

  function startEditProduct(id) {
    const prod = state.products.find(p => p.id === id);
    if (!prod) return;
    editingProductId = prod.id;
    pendingImageData = prod.image || '';

    document.getElementById('productFormTitle').textContent = 'تعديل الهدية';
    document.getElementById('prodTitle').value = prod.title;
    renderAdminCategorySelect();
    document.getElementById('prodCategory').value = prod.categoryId || '';

    const isContact = !prod.price || prod.price.trim() === 'تواصل للسعر';
    document.getElementById('prodContactPrice').checked = isContact;
    document.getElementById('prodPrice').disabled = isContact;
    document.getElementById('prodPrice').value = isContact ? '' : prod.price;

    document.getElementById('prodDesc').value = prod.description || '';
    document.getElementById('prodFeatured').checked = Boolean(prod.featured);

    const prev = document.getElementById('uploadPreview');
    if (pendingImageData) {
      prev.src = pendingImageData;
      prev.classList.add('has-image');
      document.getElementById('uploadPlaceholder').style.display = 'none';
    } else {
      prev.src = '';
      prev.classList.remove('has-image');
      document.getElementById('uploadPlaceholder').style.display = 'block';
    }

    document.getElementById('prodSubmitBtn').textContent = 'تحديث الهدية';
    document.getElementById('prodCancelBtn').style.display = 'inline-flex';
    document.getElementById('prodTitle').focus();
  }

  function renderAdminProductsList() {
    const list = document.getElementById('adminProductsList');
    const countEl = document.getElementById('adminProductsCount');
    if (!list) return;
    if (countEl) countEl.textContent = `${state.products.length} منتج`;

    if (state.products.length === 0) {
      list.innerHTML = `<div class="empty-state" style="padding:36px 16px;"><p style="margin:0;">لا توجد هدايا مضافة بعد. أضف أول هدية من النموذج الجانبي.</p></div>`;
      return;
    }

    list.innerHTML = state.products.map((prod, idx) => `
      <div class="admin-list-item">
        <img class="admin-item-thumb" src="${escapeHTML(prod.image || 'assets/classic-box-detail.jpg')}" alt="${escapeHTML(prod.title)}" />
        <div class="admin-item-info">
          <div class="admin-item-title">${escapeHTML(prod.title)}</div>
          <div class="admin-item-meta">
            <span>${escapeHTML(categoryNameById(prod.categoryId))}</span>
            <span>•</span>
            <span>${escapeHTML(prod.price || 'تواصل للسعر')}</span>
          </div>
        </div>
        <div class="admin-item-actions">
          ${confirmDeleteProductId === prod.id ? `
            <div class="confirm-bar">
              <span>حذف؟</span>
              <button type="button" class="confirm-yes" data-confirm-del-prod="${escapeHTML(prod.id)}">نعم</button>
              <button type="button" class="confirm-no" data-cancel-del>إلغاء</button>
            </div>
          ` : `
            <button type="button" class="btn-icon" title="تحريك لأعلى" data-move-prod="${escapeHTML(prod.id)}" data-dir="up" ${idx === 0 ? 'disabled' : ''}>${ICONS.up}</button>
            <button type="button" class="btn-icon" title="تحريك لأسفل" data-move-prod="${escapeHTML(prod.id)}" data-dir="down" ${idx === state.products.length - 1 ? 'disabled' : ''}>${ICONS.down}</button>
            <button type="button" class="btn-icon" title="تعديل" data-edit-prod="${escapeHTML(prod.id)}">${ICONS.edit}</button>
            <button type="button" class="btn-icon danger" title="حذف" data-ask-del-prod="${escapeHTML(prod.id)}">${ICONS.trash}</button>
          `}
        </div>
      </div>
    `).join('');

    list.querySelectorAll('[data-move-prod]').forEach(btn => {
      btn.addEventListener('click', async () => {
        await AtharStore.moveProduct(btn.dataset.moveProd, btn.dataset.dir);
        await refreshState();
        toast('تم تحديث ترتيب الهدايا');
      });
    });

    list.querySelectorAll('[data-edit-prod]').forEach(btn => {
      btn.addEventListener('click', () => startEditProduct(btn.dataset.editProd));
    });

    list.querySelectorAll('[data-ask-del-prod]').forEach(btn => {
      btn.addEventListener('click', () => {
        confirmDeleteProductId = btn.dataset.askDelProd;
        renderAdminProductsList();
      });
    });

    list.querySelectorAll('[data-confirm-del-prod]').forEach(btn => {
      btn.addEventListener('click', async () => {
        const id = btn.dataset.confirmDelProd;
        await AtharStore.deleteProduct(id);
        confirmDeleteProductId = null;
        if (editingProductId === id) resetProductForm();
        await refreshState();
        toast('تم حذف الهدية بنجاح');
      });
    });

    list.querySelectorAll('[data-cancel-del]').forEach(btn => {
      btn.addEventListener('click', () => {
        confirmDeleteProductId = null;
        renderAdminProductsList();
      });
    });
  }

  function resetCategoryForm() {
    editingCategoryId = null;
    document.getElementById('catName').value = '';
    document.getElementById('catFormTitle').textContent = 'إضافة قسم جديد';
    document.getElementById('catSubmitBtn').textContent = 'إضافة القسم';
    document.getElementById('catCancelBtn').style.display = 'none';
  }

  function renderAdminCategoriesList() {
    const list = document.getElementById('adminCategoriesList');
    if (!list) return;

    if (state.categories.length === 0) {
      list.innerHTML = `<div class="empty-state" style="padding:36px 16px;"><p style="margin:0;">لا توجد أقسام حالياً. أضف أول قسم للبدء.</p></div>`;
      return;
    }

    list.innerHTML = state.categories.map((cat, idx) => {
      const count = state.products.filter(p => p.categoryId === cat.id).length;
      return `
        <div class="cat-list-item">
          <div>
            <span class="cat-list-name">${escapeHTML(cat.name)}</span>
            <span class="cat-list-count">(${count} هدية)</span>
          </div>
          <div class="admin-item-actions">
            ${confirmDeleteCategoryId === cat.id ? `
              <div class="confirm-bar">
                <span>حذف القسم؟</span>
                <button type="button" class="confirm-yes" data-confirm-del-cat="${escapeHTML(cat.id)}">نعم</button>
                <button type="button" class="confirm-no" data-cancel-del-cat>إلغاء</button>
              </div>
            ` : `
              <button type="button" class="btn-icon" title="تحريك لأعلى" data-move-cat="${escapeHTML(cat.id)}" data-dir="up" ${idx === 0 ? 'disabled' : ''}>${ICONS.up}</button>
              <button type="button" class="btn-icon" title="تحريك لأسفل" data-move-cat="${escapeHTML(cat.id)}" data-dir="down" ${idx === state.categories.length - 1 ? 'disabled' : ''}>${ICONS.down}</button>
              <button type="button" class="btn-icon" title="تعديل" data-edit-cat="${escapeHTML(cat.id)}">${ICONS.edit}</button>
              <button type="button" class="btn-icon danger" title="حذف" data-ask-del-cat="${escapeHTML(cat.id)}">${ICONS.trash}</button>
            `}
          </div>
        </div>
      `;
    }).join('');

    list.querySelectorAll('[data-move-cat]').forEach(btn => {
      btn.addEventListener('click', async () => {
        await AtharStore.moveCategory(btn.dataset.moveCat, btn.dataset.dir);
        await refreshState();
        toast('تم تحديث ترتيب الأقسام');
      });
    });

    list.querySelectorAll('[data-edit-cat]').forEach(btn => {
      btn.addEventListener('click', () => {
        const cat = state.categories.find(c => c.id === btn.dataset.editCat);
        if (!cat) return;
        editingCategoryId = cat.id;
        document.getElementById('catName').value = cat.name;
        document.getElementById('catFormTitle').textContent = 'تعديل اسم القسم';
        document.getElementById('catSubmitBtn').textContent = 'تحديث القسم';
        document.getElementById('catCancelBtn').style.display = 'inline-flex';
        document.getElementById('catName').focus();
      });
    });

    list.querySelectorAll('[data-ask-del-cat]').forEach(btn => {
      btn.addEventListener('click', () => {
        confirmDeleteCategoryId = btn.dataset.askDelCat;
        renderAdminCategoriesList();
      });
    });

    list.querySelectorAll('[data-confirm-del-cat]').forEach(btn => {
      btn.addEventListener('click', async () => {
        await AtharStore.deleteCategory(btn.dataset.confirmDelCat);
        if (editingCategoryId === btn.dataset.confirmDelCat) resetCategoryForm();
        confirmDeleteCategoryId = null;
        await refreshState();
        toast('تم حذف القسم');
      });
    });

    list.querySelectorAll('[data-cancel-del-cat]').forEach(btn => {
      btn.addEventListener('click', () => {
        confirmDeleteCategoryId = null;
        renderAdminCategoriesList();
      });
    });
  }

  function renderAdminSettings() {
    const modeEl = document.getElementById('storageModeLabel');
    if (modeEl) modeEl.textContent = state.storageMode;
    const pinToggle = document.getElementById('settingPinEnabled');
    if (pinToggle) pinToggle.checked = state.settings.pinEnabled;
  }

  async function refreshState() {
    state = await AtharStore.getState();
    renderFilters();
    renderProducts();
    if (document.getElementById('adminOverlay')?.classList.contains('open')) {
      renderAdminAll();
    }
  }

  /* Bind Events */
  function bindEvents() {
    // Sticky header scroll elevation
    const header = document.getElementById('siteHeader');
    window.addEventListener('scroll', () => {
      header?.classList.toggle('scrolled', window.scrollY > 24);
    }, { passive: true });

    // Mobile drawer toggle
    const menuToggle = document.getElementById('menuToggle');
    const mobileNav = document.getElementById('mobileNav');
    menuToggle?.addEventListener('click', () => {
      const open = mobileNav.classList.toggle('open');
      menuToggle.setAttribute('aria-expanded', String(open));
    });
    mobileNav?.querySelectorAll('a').forEach(a => {
      a.addEventListener('click', () => {
        mobileNav.classList.remove('open');
        menuToggle?.setAttribute('aria-expanded', 'false');
      });
    });

    // Lightbox events
    document.getElementById('lightboxClose')?.addEventListener('click', closeLightbox);
    document.getElementById('lightbox')?.addEventListener('click', (e) => {
      if (e.target.id === 'lightbox') closeLightbox();
    });

    // Admin open/close
    document.getElementById('openAdminBtn')?.addEventListener('click', openAdmin);
    document.getElementById('adminClose')?.addEventListener('click', closeAdmin);
    document.getElementById('adminOverlay')?.addEventListener('click', (e) => {
      if (e.target.id === 'adminOverlay') closeAdmin();
    });

    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape') {
        closeLightbox();
        closeAdmin();
      }
    });

    // PIN Gate form
    document.getElementById('adminPinForm')?.addEventListener('submit', (e) => {
      e.preventDefault();
      const input = document.getElementById('adminPinInput').value.trim();
      if (input === state.settings.pin) {
        adminUnlocked = true;
        document.getElementById('adminPinGate').style.display = 'none';
        const ws = document.getElementById('adminWorkspace');
        ws.style.display = 'flex';
        ws.style.flexDirection = 'column';
        ws.style.flex = '1';
        ws.style.minHeight = '0';
        renderAdminAll();
        toast('مرحباً بك في لوحة إدارة أثَر');
      } else {
        document.getElementById('pinError').textContent = 'رمز الدخول غير صحيح. الرمز الافتراضي: 1234';
      }
    });

    // Admin Tabs
    document.querySelectorAll('.admin-tab').forEach(tab => {
      tab.addEventListener('click', () => {
        document.querySelectorAll('.admin-tab').forEach(t => t.classList.remove('active'));
        document.querySelectorAll('.admin-panel-view').forEach(v => v.classList.remove('active'));
        tab.classList.add('active');
        document.getElementById(tab.dataset.tab)?.classList.add('active');
      });
    });

    // Price checkbox toggle
    document.getElementById('prodContactPrice')?.addEventListener('change', (e) => {
      const priceInput = document.getElementById('prodPrice');
      priceInput.disabled = e.target.checked;
      if (e.target.checked) priceInput.value = '';
    });

    // Image Upload & Drag-Drop
    const uploadZone = document.getElementById('uploadZone');
    const fileInput = document.getElementById('prodImageInput');

    async function handleFile(file) {
      if (!file) return;
      try {
        const compressed = await AtharStore.compressImageFile(file);
        pendingImageData = compressed;
        const prev = document.getElementById('uploadPreview');
        prev.src = compressed;
        prev.classList.add('has-image');
        document.getElementById('uploadPlaceholder').style.display = 'none';
      } catch (err) {
        toast(err.message || 'تعذر رفع الصورة');
      }
    }

    fileInput?.addEventListener('change', (e) => handleFile(e.target.files?.[0]));
    uploadZone?.addEventListener('dragover', (e) => {
      e.preventDefault();
      uploadZone.classList.add('dragover');
    });
    uploadZone?.addEventListener('dragleave', () => uploadZone.classList.remove('dragover'));
    uploadZone?.addEventListener('drop', (e) => {
      e.preventDefault();
      uploadZone.classList.remove('dragover');
      handleFile(e.dataTransfer?.files?.[0]);
    });

    // Product Form Submit
    document.getElementById('productForm')?.addEventListener('submit', async (e) => {
      e.preventDefault();
      const title = document.getElementById('prodTitle').value.trim();
      const categoryId = document.getElementById('prodCategory').value;
      const isContact = document.getElementById('prodContactPrice').checked;
      const priceVal = isContact ? 'تواصل للسعر' : (document.getElementById('prodPrice').value.trim() || 'تواصل للسعر');
      const description = document.getElementById('prodDesc').value.trim();
      const featured = document.getElementById('prodFeatured').checked;

      if (!title) {
        toast('يرجى إدخال اسم الهدية');
        return;
      }

      const image = pendingImageData || 'assets/classic-box-detail.jpg';

      if (editingProductId) {
        const existing = state.products.find(p => p.id === editingProductId);
        await AtharStore.saveProduct({
          ...existing,
          title,
          categoryId,
          price: priceVal,
          description,
          image,
          featured
        });
        toast('تم تحديث بيانات الهدية');
      } else {
        await AtharStore.saveProduct({
          title,
          categoryId,
          price: priceVal,
          description,
          image,
          featured
        });
        toast('تمت إضافة الهدية بنجاح');
      }

      resetProductForm();
      await refreshState();
    });

    document.getElementById('prodCancelBtn')?.addEventListener('click', resetProductForm);

    // Category Form Submit
    document.getElementById('categoryForm')?.addEventListener('submit', async (e) => {
      e.preventDefault();
      const name = document.getElementById('catName').value.trim();
      if (!name) {
        toast('يرجى إدخال اسم القسم');
        return;
      }

      if (editingCategoryId) {
        const existing = state.categories.find(c => c.id === editingCategoryId);
        await AtharStore.saveCategory({ ...existing, name });
        toast('تم تحديث اسم القسم');
      } else {
        await AtharStore.saveCategory({ name });
        toast('تمت إضافة القسم الجديد');
      }

      resetCategoryForm();
      await refreshState();
    });

    document.getElementById('catCancelBtn')?.addEventListener('click', resetCategoryForm);

    // Settings Form
    document.getElementById('settingsPinForm')?.addEventListener('submit', async (e) => {
      e.preventDefault();
      const pinEnabled = document.getElementById('settingPinEnabled').checked;
      const newPin = document.getElementById('settingNewPin').value.trim();
      await AtharStore.updateSettings({
        pinEnabled,
        pin: newPin || undefined
      });
      document.getElementById('settingNewPin').value = '';
      await refreshState();
      toast('تم حفظ إعدادات الحماية');
    });

    // Export JSON
    document.getElementById('exportBackupBtn')?.addEventListener('click', async () => {
      const json = await AtharStore.exportJSON();
      const blob = new Blob([json], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `athar-catalog-backup-${new Date().toISOString().slice(0, 10)}.json`;
      a.click();
      URL.revokeObjectURL(url);
      toast('تم تحميل نسخة احتياطية من الكتالوج');
    });

    // Import JSON
    document.getElementById('importBackupInput')?.addEventListener('change', async (e) => {
      const file = e.target.files?.[0];
      if (!file) return;
      try {
        const text = await file.text();
        await AtharStore.importJSON(text);
        await refreshState();
        toast('تم استيراد البيانات بنجاح');
      } catch (err) {
        toast('تعذر استيراد الملف: تأكد من صحة الصيغة');
      }
      e.target.value = '';
    });

    // Reset Defaults (inline double-click confirmation)
    const resetBtn = document.getElementById('resetCatalogBtn');
    let resetArmed = false;
    resetBtn?.addEventListener('click', async () => {
      if (!resetArmed) {
        resetArmed = true;
        resetBtn.textContent = 'اضغط مرة أخرى لتأكيد الاستعادة';
        setTimeout(() => {
          resetArmed = false;
          resetBtn.textContent = 'استعادة المنتجات التجريبية';
        }, 4000);
        return;
      }
      resetArmed = false;
      resetBtn.textContent = 'استعادة المنتجات التجريبية';
      await AtharStore.resetToDefaults();
      resetProductForm();
      resetCategoryForm();
      await refreshState();
      toast('تمت استعادة البيانات الافتراضية');
    });

    // Scroll Reveal Observer
    const observer = new IntersectionObserver((entries) => {
      entries.forEach(entry => {
        if (entry.isIntersecting) {
          entry.target.classList.add('visible');
          observer.unobserve(entry.target);
        }
      });
    }, { threshold: 0.04, rootMargin: '0px 0px -20px 0px' });

    document.querySelectorAll('.reveal').forEach(el => observer.observe(el));
  }

  /* Init */
  async function start() {
    state = await AtharStore.init();
    renderPackages();
    renderFilters();
    renderProducts();
    bindEvents();
  }

  document.addEventListener('DOMContentLoaded', start);
})();
