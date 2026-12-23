(function () {
  const Store = window.MundoMagicoStore;
  let state = Store.loadState();

  let selectedCategory = 'all';
  let selectedType = 'all';
  let searchQuery = '';
  let atelier3D = null;
  let static3D = false;

  const catalogGrid = document.getElementById('catalog-grid');
  const catalogEmpty = document.getElementById('catalog-empty');
  const categoryPills = document.getElementById('category-pills');
  const searchInput = document.getElementById('catalog-search');
  const typeSelect = document.getElementById('catalog-type-filter');
  const cartBadge = document.getElementById('cart-count-badge');

  function showToast(msg) {
    const toast = document.getElementById('toast');
    if (!toast) return;
    toast.textContent = msg;
    toast.classList.remove('hidden');
    clearTimeout(toast._timer);
    toast._timer = setTimeout(() => toast.classList.add('hidden'), 3200);
  }

  function getCategorySvg(catId) {
    const icons = {
      escolar: '<path d="M4 19.5A2.5 2.5 0 0 1 6.5 17H20"/><path d="M6.5 2H20v20H6.5A2.5 2.5 0 0 1 4 19.5v-15A2.5 2.5 0 0 1 6.5 2z"/><line x1="9" y1="7" x2="16" y2="7"/>',
      cadernos: '<rect x="5" y="3" width="14" height="18" rx="2"/><line x1="9" y1="3" x2="9" y2="21"/><line x1="12" y1="8" x2="16" y2="8"/>',
      copos: '<path d="M17 8h1a4 4 0 1 1 0 8h-1"/><path d="M3 8h14v9a4 4 0 0 1-4 4H7a4 4 0 0 1-4-4Z"/><line x1="6" y1="2" x2="6" y2="4"/><line x1="10" y1="2" x2="10" y2="4"/>',
      lembrancinhas: '<path d="M9 3h6v3l2 3v10a2 2 0 0 1-2 2H9a2 2 0 0 1-2-2V9l2-3V3z"/><line x1="7" y1="13" x2="17" y2="13"/>',
      papelaria: '<circle cx="6" cy="6" r="3"/><circle cx="6" cy="18" r="3"/><line x1="20" y1="4" x2="8.12" y2="15.88"/><line x1="14.47" y1="14.48" x2="20" y2="20"/>',
      'impressao-3d': '<path d="M12 2L2 7l10 5 10-5-10-5z"/><path d="M2 17l10 5 10-5"/><path d="M2 12l10 5 10-5"/>'
    };
    const meta = Store.getCategoryMeta(catId);
    const path = icons[catId] || icons.papelaria;
    return `
      <div class="h-44 rounded-lg bg-[#FAF7F2] border border-[#E6DDD2] flex flex-col items-center justify-center p-4 text-center">
        <svg class="text-[#9A7B6B] mb-2.5" width="30" height="30" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round">${path}</svg>
        <span class="text-[11px] font-semibold uppercase tracking-wider text-[#6E4B3A]">${meta.label}</span>
        <span class="text-[11px] text-[#9A7B6B] mt-0.5">Aguardando foto real</span>
      </div>
    `;
  }

  function renderCategoryPills() {
    if (!categoryPills) return;
    const allBtn = `
      <button type="button" data-cat="all" class="px-3.5 py-1.5 rounded-lg text-xs font-semibold border transition cursor-pointer ${selectedCategory === 'all' ? 'bg-[#D92B6B] text-white border-[#D92B6B]' : 'bg-[#FAF7F2] text-[#6E4B3A] border-[#E6DDD2] hover:border-[#D1C3B4]'}">
        Todos
      </button>
    `;
    const catBtns = Store.CATEGORIES.map((cat) => {
      const active = selectedCategory === cat.id;
      return `
        <button type="button" data-cat="${cat.id}" class="px-3.5 py-1.5 rounded-lg text-xs font-semibold border transition cursor-pointer ${active ? 'bg-[#D92B6B] text-white border-[#D92B6B]' : 'bg-[#FAF7F2] text-[#6E4B3A] border-[#E6DDD2] hover:border-[#D1C3B4]'}">
          ${cat.label}
        </button>
      `;
    }).join('');
    categoryPills.innerHTML = allBtn + catBtns;

    categoryPills.querySelectorAll('button[data-cat]').forEach((btn) => {
      btn.addEventListener('click', () => {
        selectedCategory = btn.getAttribute('data-cat');
        renderCategoryPills();
        renderCatalog();
      });
    });
  }

  function renderCatalog() {
    if (!catalogGrid) return;
    const q = searchQuery.trim().toLowerCase();
    const filtered = state.products.filter((p) => {
      if (!p.active) return false;
      if (selectedCategory !== 'all' && p.category !== selectedCategory) return false;
      if (selectedType !== 'all' && p.orderType !== selectedType) return false;
      if (q && !(p.name.toLowerCase().includes(q) || p.shortDesc.toLowerCase().includes(q))) return false;
      return true;
    });

    if (filtered.length === 0) {
      catalogGrid.innerHTML = '';
      catalogEmpty.classList.remove('hidden');
      return;
    }

    catalogEmpty.classList.add('hidden');
    catalogGrid.innerHTML = filtered.map((p) => {
      const isOnline = p.orderType === 'online';
      const badgeClass = isOnline
        ? 'bg-[#FCEBF1] text-[#B81F57]'
        : 'bg-[#F3EDE4] text-[#6E4B3A]';
      const badgeText = isOnline ? 'Pedido Online' : 'Sob Orçamento';
      const ctaText = isOnline ? 'Personalizar' : 'Solicitar orçamento';
      const ctaClass = isOnline
        ? 'bg-[#D92B6B] hover:bg-[#B81F57] text-white'
        : 'bg-[#3D1E10] hover:bg-[#5A2D18] text-white';

      return `
        <article class="bg-white rounded-xl border border-[#E6DDD2] p-4 flex flex-col justify-between">
          <div>
            ${p.imageUrl ? `<img src="${p.imageUrl}" alt="${p.name}" class="h-44 w-full object-cover rounded-lg border border-[#E6DDD2]" />` : getCategorySvg(p.category)}
            <div class="mt-3.5 flex items-center justify-between gap-2">
              <span class="text-[11px] font-semibold px-2 py-0.5 rounded ${badgeClass}">${badgeText}</span>
              <span class="tabular-nums text-[11px] font-medium text-[#9A7B6B]">${p.productionTime}</span>
            </div>
            <h3 class="font-editorial text-lg font-semibold text-[#3D1E10] mt-2 leading-snug">${p.name}</h3>
            <p class="text-xs text-[#6E4B3A] mt-1.5 leading-relaxed">${p.shortDesc}</p>
          </div>

          <div class="mt-5 pt-3 border-t border-[#E6DDD2] flex items-center justify-between gap-2">
            <div>
              <span class="text-[10px] uppercase tracking-wider font-semibold text-[#9A7B6B] block">Valor</span>
              <span class="tabular-nums text-sm font-bold text-[#3D1E10]">${Store.formatPrice(p)}</span>
            </div>
            <div class="flex items-center gap-1.5">
              <button type="button" data-open-3d="${p.id}" class="text-xs font-semibold px-2.5 py-2 rounded-lg bg-[#FAF7F2] text-[#3D1E10] border border-[#E6DDD2] hover:border-[#D92B6B] transition cursor-pointer" title="Girar produto em 3D ou testar câmera RA">
                3D / RA
              </button>
              <button type="button" data-open-product="${p.id}" class="${ctaClass} text-xs font-semibold px-3.5 py-2 rounded-lg transition cursor-pointer">
                ${ctaText}
              </button>
            </div>
          </div>
        </article>
      `;
    }).join('');

    catalogGrid.querySelectorAll('button[data-open-product]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const prod = state.products.find((x) => x.id === btn.getAttribute('data-open-product'));
        if (prod) openProductModal(prod);
      });
    });

    catalogGrid.querySelectorAll('button[data-open-3d]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const prod = state.products.find((x) => x.id === btn.getAttribute('data-open-3d'));
        if (prod && window.MundoMagico3DViewer) window.MundoMagico3DViewer.open(prod);
      });
    });
  }

  function renderGalleryAndReviews() {
    const galGrid = document.getElementById('gallery-grid');
    if (galGrid) {
      galGrid.innerHTML = state.gallery.map((item) => {
        const meta = Store.getCategoryMeta(item.category);
        return `
          <div class="bg-[#FAF7F2] rounded-xl border border-[#E6DDD2] p-4">
            ${item.imageUrl ? `<img src="${item.imageUrl}" alt="${item.title}" class="h-44 w-full object-cover rounded-lg" />` : getCategorySvg(item.category)}
            <div class="mt-3">
              <span class="text-[11px] font-semibold text-[#D92B6B]">${meta.label}</span>
              <h3 class="font-editorial text-base font-semibold text-[#3D1E10] mt-0.5">${item.title}</h3>
              <p class="text-xs text-[#6E4B3A] mt-1">${item.caption}</p>
            </div>
          </div>
        `;
      }).join('');
    }

    const revGrid = document.getElementById('reviews-grid');
    if (revGrid) {
      revGrid.innerHTML = state.reviews.map((rev) => `
        <div class="bg-[#FAF7F2] rounded-xl p-5 border border-[#E6DDD2]">
          <div class="flex items-center justify-between text-xs mb-2">
            <span class="text-[#3D1E10] font-semibold">${rev.product}</span>
            ${rev.isDemo ? '<span class="text-[10px] font-medium px-2 py-0.5 rounded bg-white text-[#9A7B6B] border border-[#E6DDD2]">Exemplo</span>' : ''}
          </div>
          <p class="text-xs text-[#6E4B3A] leading-relaxed">"${rev.text}"</p>
          <p class="text-xs font-semibold text-[#3D1E10] mt-3 pt-2 border-t border-[#E6DDD2]">${rev.author}</p>
        </div>
      `).join('');
    }
  }

  // Modal: Personalização ou Orçamento
  const modal = document.getElementById('product-modal');
  const modalForm = document.getElementById('modal-form');

  function openProductModal(product) {
    if (!modal || !modalForm) return;
    const isOnline = product.orderType === 'online';
    const badge = document.getElementById('modal-badge');
    badge.textContent = isOnline ? 'Pedido Online' : 'Sob Orçamento';
    badge.className = `inline-block text-[11px] font-semibold uppercase tracking-wider px-2 py-0.5 rounded ${isOnline ? 'bg-[#FCEBF1] text-[#B81F57]' : 'bg-[#F3EDE4] text-[#6E4B3A]'}`;

    document.getElementById('modal-title').textContent = product.name;
    document.getElementById('modal-price').textContent = Store.formatPrice(product);
    document.getElementById('modal-desc').textContent = product.shortDesc;

    const customFieldsHtml = (product.fields || []).map((f) => {
      if (f.type === 'select') {
        const opts = (f.options || []).map((o) => `<option value="${o}">${o}</option>`).join('');
        return `
          <div>
            <label class="block text-xs font-semibold text-[#3D1E10] mb-1">${f.label}${f.required ? ' *' : ''}</label>
            <select name="${f.id}" ${f.required ? 'required' : ''} class="w-full px-3 py-2 rounded-lg bg-[#FAF7F2] border border-[#E6DDD2] text-sm">
              ${opts}
            </select>
          </div>
        `;
      }
      return `
        <div>
          <label class="block text-xs font-semibold text-[#3D1E10] mb-1">${f.label}${f.required ? ' *' : ''}</label>
          <input type="text" name="${f.id}" ${f.required ? 'required' : ''} placeholder="${f.placeholder || ''}" class="w-full px-3 py-2 rounded-lg bg-[#FAF7F2] border border-[#E6DDD2] text-sm" />
        </div>
      `;
    }).join('');

    const extraHtml = isOnline
      ? `
        <div>
          <label class="block text-xs font-semibold text-[#3D1E10] mb-1">Quantidade</label>
          <input type="number" name="quantity" min="1" value="1" class="w-24 px-3 py-2 rounded-lg bg-[#FAF7F2] border border-[#E6DDD2] text-sm font-semibold tabular-nums" />
        </div>
        <div>
          <label class="block text-xs font-semibold text-[#3D1E10] mb-1">Observações (opcional)</label>
          <textarea name="notes" rows="2" placeholder="Detalhes adicionais..." class="w-full px-3 py-2 rounded-lg bg-[#FAF7F2] border border-[#E6DDD2] text-sm"></textarea>
        </div>
        <button type="submit" class="w-full bg-[#D92B6B] hover:bg-[#B81F57] text-white text-sm font-semibold py-2.5 rounded-lg transition cursor-pointer">
          Adicionar ao pedido
        </button>
      `
      : `
        <div class="grid sm:grid-cols-2 gap-3">
          <div>
            <label class="block text-xs font-semibold text-[#3D1E10] mb-1">Seu nome *</label>
            <input type="text" name="client_name" required placeholder="Nome completo" class="w-full px-3 py-2 rounded-lg bg-[#FAF7F2] border border-[#E6DDD2] text-sm" />
          </div>
          <div>
            <label class="block text-xs font-semibold text-[#3D1E10] mb-1">Seu WhatsApp *</label>
            <input type="tel" name="client_phone" required placeholder="(31) 99999-9999" class="w-full px-3 py-2 rounded-lg bg-[#FAF7F2] border border-[#E6DDD2] text-sm" />
          </div>
        </div>
        <div>
          <label class="block text-xs font-semibold text-[#3D1E10] mb-1">Bairro / Cidade (Betim e região)</label>
          <input type="text" name="client_city" placeholder="Ex: Centro, Betim" class="w-full px-3 py-2 rounded-lg bg-[#FAF7F2] border border-[#E6DDD2] text-sm" />
        </div>
        <div>
          <label class="block text-xs font-semibold text-[#3D1E10] mb-1">Detalhes do projeto</label>
          <textarea name="notes" rows="3" placeholder="Descreva sua ideia, prazo ou quantidades..." class="w-full px-3 py-2 rounded-lg bg-[#FAF7F2] border border-[#E6DDD2] text-sm"></textarea>
        </div>
        <button type="submit" class="w-full bg-[#3D1E10] hover:bg-[#5A2D18] text-white text-sm font-semibold py-2.5 rounded-lg transition cursor-pointer">
          Enviar orçamento no WhatsApp
        </button>
      `;

    modalForm.innerHTML = customFieldsHtml + extraHtml;
    modalForm.onsubmit = (e) => {
      e.preventDefault();
      const fd = new FormData(modalForm);
      const customData = {};
      (product.fields || []).forEach((f) => {
        customData[f.label] = fd.get(f.id) || '';
      });
      const notes = fd.get('notes') || '';

      if (isOnline) {
        const qty = Math.max(1, parseInt(fd.get('quantity') || '1', 10));
        state.cart.push({
          cartId: 'ci-' + Date.now(),
          productId: product.id,
          name: product.name,
          price: product.price,
          quantity: qty,
          customData,
          notes
        });
        Store.saveState(state);
        updateCartUI();
        closeProductModal();
        showToast('Item adicionado ao seu pedido.');
        openCartDrawer();
      } else {
        const clientName = fd.get('client_name') || '';
        const clientPhone = fd.get('client_phone') || '';
        const clientCity = fd.get('client_city') || 'Betim e Região';
        const quoteOrder = {
          id: 'ORC-' + String(Date.now()).slice(-5),
          type: 'quote',
          status: 'Novo',
          createdAt: new Date().toISOString(),
          clientName,
          clientPhone,
          delivery: clientCity,
          items: [{ name: product.name, quantity: 1, customData, notes }]
        };
        state.orders.unshift(quoteOrder);
        Store.saveState(state);

        const detailsText = Object.entries(customData)
          .map(([k, v]) => `• ${k}: ${v}`)
          .join('\n');
        const msg = `Olá Mundo Mágico! Gostaria de um orçamento para:\n*${product.name}*\n${detailsText}\n${notes ? `• Detalhes: ${notes}\n` : ''}• Nome: ${clientName}\n• Região: ${clientCity}`;
        closeProductModal();
        showToast('Orçamento registrado. Abrindo WhatsApp...');
        window.open(Store.buildWhatsAppUrl(msg), '_blank', 'noopener');
      }
    };

    modal.classList.remove('hidden');
  }

  function closeProductModal() {
    if (modal) modal.classList.add('hidden');
  }

  // Cart Drawer
  const cartDrawer = document.getElementById('cart-drawer');
  function openCartDrawer() {
    if (cartDrawer) cartDrawer.classList.remove('hidden');
  }
  function closeCartDrawer() {
    if (cartDrawer) cartDrawer.classList.add('hidden');
  }

  function updateCartUI() {
    const totalCount = state.cart.reduce((sum, i) => sum + i.quantity, 0);
    if (cartBadge) cartBadge.textContent = String(totalCount);

    const container = document.getElementById('cart-items-container');
    const subtotalEl = document.getElementById('cart-subtotal');
    if (!container) return;

    if (state.cart.length === 0) {
      container.innerHTML = `
        <div class="text-center py-12">
          <p class="font-editorial text-base font-semibold text-[#3D1E10]">Seu pedido está vazio</p>
          <p class="text-xs text-[#6E4B3A] mt-1">Escolha um produto no catálogo e preencha a personalização.</p>
        </div>
      `;
      if (subtotalEl) subtotalEl.textContent = 'R$ 0,00';
      return;
    }

    let sum = 0;
    let hasUndefinedPrice = false;
    container.innerHTML = state.cart.map((item) => {
      if (item.price && Number(item.price) > 0) {
        sum += Number(item.price) * item.quantity;
      } else {
        hasUndefinedPrice = true;
      }
      const details = Object.entries(item.customData || {})
        .filter(([, v]) => v)
        .map(([k, v]) => `<span class="block text-[11px] text-[#6E4B3A]"><strong>${k}:</strong> ${v}</span>`)
        .join('');
      return `
        <div class="bg-[#FAF7F2] border border-[#E6DDD2] rounded-lg p-3.5">
          <div class="flex items-start justify-between gap-2">
            <div>
              <h4 class="font-semibold text-sm text-[#3D1E10]">${item.name}</h4>
              <p class="tabular-nums text-xs font-bold text-[#D92B6B]">${item.price ? Number(item.price).toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' }) : 'Preço a definir'}</p>
            </div>
            <button type="button" data-remove-cart="${item.cartId}" class="text-xs text-[#6E4B3A] hover:text-[#D92B6B] font-semibold cursor-pointer" aria-label="Remover item">✕</button>
          </div>
          <div class="mt-2 space-y-0.5">${details}</div>
          ${item.notes ? `<p class="text-[11px] text-[#6E4B3A] mt-1 italic">Obs: ${item.notes}</p>` : ''}
          <div class="mt-3 flex items-center gap-2">
            <button type="button" data-qty-dec="${item.cartId}" class="w-7 h-7 rounded bg-white border border-[#E6DDD2] font-semibold text-sm cursor-pointer">-</button>
            <span class="tabular-nums text-xs font-semibold px-2">${item.quantity}</span>
            <button type="button" data-qty-inc="${item.cartId}" class="w-7 h-7 rounded bg-white border border-[#E6DDD2] font-semibold text-sm cursor-pointer">+</button>
          </div>
        </div>
      `;
    }).join('');

    if (subtotalEl) {
      subtotalEl.textContent = hasUndefinedPrice
        ? (sum > 0 ? `${sum.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' })} + a definir` : 'A definir no WhatsApp')
        : sum.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });
    }

    container.querySelectorAll('[data-remove-cart]').forEach((b) => {
      b.addEventListener('click', () => {
        state.cart = state.cart.filter((i) => i.cartId !== b.getAttribute('data-remove-cart'));
        Store.saveState(state);
        updateCartUI();
      });
    });
    container.querySelectorAll('[data-qty-dec]').forEach((b) => {
      b.addEventListener('click', () => {
        const it = state.cart.find((i) => i.cartId === b.getAttribute('data-qty-dec'));
        if (it && it.quantity > 1) it.quantity -= 1;
        Store.saveState(state);
        updateCartUI();
      });
    });
    container.querySelectorAll('[data-qty-inc]').forEach((b) => {
      b.addEventListener('click', () => {
        const it = state.cart.find((i) => i.cartId === b.getAttribute('data-qty-inc'));
        if (it) it.quantity += 1;
        Store.saveState(state);
        updateCartUI();
      });
    });
  }

  // Checkout submit
  const checkoutForm = document.getElementById('checkout-form');
  if (checkoutForm) {
    checkoutForm.addEventListener('submit', (e) => {
      e.preventDefault();
      if (state.cart.length === 0) {
        showToast('Adicione pelo menos 1 item antes de finalizar.');
        return;
      }
      const clientName = document.getElementById('checkout-name').value.trim();
      const clientPhone = document.getElementById('checkout-phone').value.trim();
      const delivery = document.getElementById('checkout-delivery').value;
      const neighborhood = document.getElementById('checkout-neighborhood').value.trim();

      const newOrder = {
        id: 'PED-' + String(Date.now()).slice(-5),
        type: 'online',
        status: 'Novo',
        createdAt: new Date().toISOString(),
        clientName,
        clientPhone,
        delivery: neighborhood ? `${delivery} (${neighborhood})` : delivery,
        items: JSON.parse(JSON.stringify(state.cart))
      };

      state.orders.unshift(newOrder);
      const itemsText = state.cart.map((it, idx) => {
        const d = Object.entries(it.customData || {}).map(([k, v]) => `   - ${k}: ${v}`).join('\n');
        return `${idx + 1}. ${it.name} (x${it.quantity})\n${d}${it.notes ? `\n   - Obs: ${it.notes}` : ''}`;
      }).join('\n\n');

      state.cart = [];
      Store.saveState(state);
      updateCartUI();
      closeCartDrawer();
      showToast(`Pedido ${newOrder.id} registrado. Abrindo WhatsApp...`);

      const msg = `Olá Mundo Mágico! Acabei de fazer o pedido *${newOrder.id}* pelo site:\n\n${itemsText}\n\n*Cliente:* ${clientName}\n*WhatsApp:* ${clientPhone}\n*Entrega:* ${newOrder.delivery}`;
      window.open(Store.buildWhatsAppUrl(msg), '_blank', 'noopener');
    });
  }

  // Event Listeners
  if (searchInput) {
    searchInput.addEventListener('input', (e) => {
      searchQuery = e.target.value;
      renderCatalog();
    });
  }
  if (typeSelect) {
    typeSelect.addEventListener('change', (e) => {
      selectedType = e.target.value;
      renderCatalog();
    });
  }
  document.getElementById('clear-filters-btn')?.addEventListener('click', () => {
    selectedCategory = 'all';
    selectedType = 'all';
    searchQuery = '';
    if (searchInput) searchInput.value = '';
    if (typeSelect) typeSelect.value = 'all';
    renderCategoryPills();
    renderCatalog();
  });

  document.getElementById('close-product-modal')?.addEventListener('click', closeProductModal);
  document.getElementById('open-cart-btn')?.addEventListener('click', openCartDrawer);
  document.getElementById('close-cart-btn')?.addEventListener('click', closeCartDrawer);

  document.getElementById('close-viewer-3d')?.addEventListener('click', () => window.MundoMagico3DViewer?.close());
  document.getElementById('btn-mode-3d')?.addEventListener('click', () => {
    window.MundoMagico3DViewer?.toggleAR(false);
    document.getElementById('btn-mode-3d').className = 'px-3 py-1.5 rounded-lg text-xs font-semibold bg-[#D92B6B] text-white cursor-pointer';
    document.getElementById('btn-mode-ar').className = 'px-3 py-1.5 rounded-lg text-xs font-semibold bg-[#FAF7F2] text-[#3D1E10] border border-[#D1C3B4] cursor-pointer';
  });
  document.getElementById('btn-mode-ar')?.addEventListener('click', () => {
    window.MundoMagico3DViewer?.toggleAR(true);
    document.getElementById('btn-mode-ar').className = 'px-3 py-1.5 rounded-lg text-xs font-semibold bg-[#D92B6B] text-white cursor-pointer';
    document.getElementById('btn-mode-3d').className = 'px-3 py-1.5 rounded-lg text-xs font-semibold bg-[#FAF7F2] text-[#3D1E10] border border-[#D1C3B4] cursor-pointer';
  });

  document.getElementById('hero-quote-btn')?.addEventListener('click', () => {
    const quoteProd = state.products.find((p) => p.orderType === 'quote');
    if (quoteProd) openProductModal(quoteProd);
  });

  // Render catalog, gallery, reviews and cart first so UI never depends on 3D init
  renderCategoryPills();
  renderCatalog();
  renderGalleryAndReviews();
  updateCartUI();

  // Init 3D Scene safely
  try {
    if (typeof window.initAtelier3D === 'function') {
      atelier3D = window.initAtelier3D({
        onSelectCategory: (catId) => {
          selectedCategory = catId;
          renderCategoryPills();
          renderCatalog();
          document.getElementById('catalogo')?.scrollIntoView({ behavior: 'smooth' });
        }
      });
    }
  } catch (err) {
    console.error('Erro ao iniciar maquete 3D:', err);
  }

  document.querySelectorAll('[data-preset-cam]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const target = btn.getAttribute('data-preset-cam');
      if (!atelier3D) return;
      if (target === 'all') atelier3D.resetView();
      else atelier3D.focusHotspot(target);
    });
  });

  const toggleMotionBtn = document.getElementById('toggle-3d-motion');
  if (toggleMotionBtn && atelier3D) {
    toggleMotionBtn.addEventListener('click', () => {
      static3D = !static3D;
      atelier3D.setStaticMode(static3D);
      toggleMotionBtn.textContent = static3D ? 'Retomar rotação' : 'Pausar rotação';
    });
  }
})();
