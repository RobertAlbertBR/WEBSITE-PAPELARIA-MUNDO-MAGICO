(function () {
  const Store = window.MundoMagicoStore;
  let state = Store.loadState();

  const loginGate = document.getElementById('admin-login-gate');
  const workspace = document.getElementById('admin-workspace');
  const pinForm = document.getElementById('pin-form');
  const pinError = document.getElementById('pin-error');

  if (pinForm) {
    pinForm.addEventListener('submit', (e) => {
      e.preventDefault();
      const val = document.getElementById('pin-input').value.trim();
      if (val === (state.adminPin || '1234')) {
        loginGate.classList.add('hidden');
        workspace.classList.remove('hidden');
        renderAll();
      } else {
        pinError.classList.remove('hidden');
      }
    });
  }

  document.querySelectorAll('[data-admin-tab]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const target = btn.getAttribute('data-admin-tab');
      document.querySelectorAll('[data-admin-tab]').forEach((b) => {
        const active = b.getAttribute('data-admin-tab') === target;
        b.className = active
          ? 'px-4 py-2 rounded-lg text-xs font-semibold bg-[#D92B6B] text-white cursor-pointer'
          : 'px-4 py-2 rounded-lg text-xs font-semibold bg-white text-[#6E4B3A] border border-[#E6DDD2] cursor-pointer';
      });
      ['products', 'orders', 'gallery'].forEach((t) => {
        document.getElementById(`tab-${t}`).classList.toggle('hidden', t !== target);
      });
    });
  });

  function renderStats() {
    const el = document.getElementById('admin-stats');
    if (!el) return;
    const activeProds = state.products.filter((p) => p.active).length;
    const onlineOrders = state.orders.filter((o) => o.type === 'online').length;
    const quotes = state.orders.filter((o) => o.type === 'quote').length;
    el.innerHTML = `
      <div class="bg-white p-4 rounded-xl border border-[#E6DDD2]">
        <span class="text-xs font-medium text-[#6E4B3A]">Produtos Ativos</span>
        <p class="tabular-nums font-editorial text-2xl font-semibold text-[#3D1E10] mt-1">${activeProds}</p>
      </div>
      <div class="bg-white p-4 rounded-xl border border-[#E6DDD2]">
        <span class="text-xs font-medium text-[#6E4B3A]">Pedidos Online</span>
        <p class="tabular-nums font-editorial text-2xl font-semibold text-[#D92B6B] mt-1">${onlineOrders}</p>
      </div>
      <div class="bg-white p-4 rounded-xl border border-[#E6DDD2]">
        <span class="text-xs font-medium text-[#6E4B3A]">Orçamentos</span>
        <p class="tabular-nums font-editorial text-2xl font-semibold text-[#3D1E10] mt-1">${quotes}</p>
      </div>
      <div class="bg-white p-4 rounded-xl border border-[#E6DDD2]">
        <span class="text-xs font-medium text-[#6E4B3A]">Itens no Portfólio</span>
        <p class="tabular-nums font-editorial text-2xl font-semibold text-[#3D1E10] mt-1">${state.gallery.length}</p>
      </div>
    `;
  }

  function renderProducts() {
    const list = document.getElementById('admin-products-list');
    if (!list) return;
    list.innerHTML = state.products.map((p) => {
      const meta = Store.getCategoryMeta(p.category);
      return `
        <div class="bg-white rounded-xl p-4 border border-[#E6DDD2] flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div class="space-y-1">
            <div class="flex flex-wrap items-center gap-2">
              <span class="text-[11px] font-semibold px-2 py-0.5 rounded bg-[#FCEBF1] text-[#B81F57]">${meta.label}</span>
              <span class="text-[11px] font-semibold px-2 py-0.5 rounded ${p.active ? 'bg-emerald-50 text-emerald-700' : 'bg-gray-100 text-gray-500'}">${p.active ? 'Ativo' : 'Pausado'}</span>
            </div>
            <h3 class="font-semibold text-sm text-[#3D1E10]">${p.name}</h3>
            <p class="text-xs text-[#6E4B3A]">${p.shortDesc}</p>
          </div>

          <div class="flex flex-wrap items-center gap-2">
            <input type="text" value="${p.modelUrl || ''}" placeholder="assets/models/item.glb" data-edit-model="${p.id}" class="w-44 px-2.5 py-1.5 rounded-lg bg-[#FAF7F2] border border-[#E6DDD2] text-xs text-[#3D1E10]" title="Caminho ou URL do modelo 3D (.glb ou .stl)" />
            <label class="text-xs font-semibold text-[#6E4B3A]">R$
              <input type="number" step="0.01" min="0" value="${p.price || ''}" placeholder="A definir" data-edit-price="${p.id}" class="w-28 ml-1 px-2.5 py-1.5 rounded-lg bg-[#FAF7F2] border border-[#E6DDD2] text-xs font-semibold tabular-nums text-[#3D1E10]" />
            </label>
            <select data-edit-type="${p.id}" class="px-2.5 py-1.5 rounded-lg bg-[#FAF7F2] border border-[#E6DDD2] text-xs font-semibold">
              <option value="online" ${p.orderType === 'online' ? 'selected' : ''}>Pedido Online</option>
              <option value="quote" ${p.orderType === 'quote' ? 'selected' : ''}>Orçamento</option>
            </select>
            <button type="button" data-toggle-active="${p.id}" class="px-3 py-1.5 rounded-lg text-xs font-semibold border border-[#E6DDD2] hover:border-[#D1C3B4] cursor-pointer">
              ${p.active ? 'Pausar' : 'Ativar'}
            </button>
            <button type="button" data-delete-prod="${p.id}" class="px-3 py-1.5 rounded-lg text-xs font-semibold text-red-700 bg-red-50 hover:bg-red-100 cursor-pointer">
              Excluir
            </button>
          </div>
        </div>
      `;
    }).join('');

    list.querySelectorAll('[data-edit-model]').forEach((inp) => {
      inp.addEventListener('change', () => {
        const prod = state.products.find((x) => x.id === inp.getAttribute('data-edit-model'));
        if (prod) {
          prod.modelUrl = inp.value.trim();
          Store.saveState(state);
        }
      });
    });

    list.querySelectorAll('[data-edit-price]').forEach((inp) => {
      inp.addEventListener('change', () => {
        const prod = state.products.find((x) => x.id === inp.getAttribute('data-edit-price'));
        if (prod) {
          const val = parseFloat(inp.value);
          prod.price = !isNaN(val) && val > 0 ? val : null;
          Store.saveState(state);
        }
      });
    });

    list.querySelectorAll('[data-edit-type]').forEach((sel) => {
      sel.addEventListener('change', () => {
        const prod = state.products.find((x) => x.id === sel.getAttribute('data-edit-type'));
        if (prod) {
          prod.orderType = sel.value;
          Store.saveState(state);
        }
      });
    });

    list.querySelectorAll('[data-toggle-active]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const prod = state.products.find((x) => x.id === btn.getAttribute('data-toggle-active'));
        if (prod) {
          prod.active = !prod.active;
          Store.saveState(state);
          renderAll();
        }
      });
    });

    list.querySelectorAll('[data-delete-prod]').forEach((btn) => {
      btn.addEventListener('click', () => {
        state.products = state.products.filter((x) => x.id !== btn.getAttribute('data-delete-prod'));
        Store.saveState(state);
        renderAll();
      });
    });
  }

  function renderOrders() {
    const list = document.getElementById('admin-orders-list');
    if (!list) return;
    if (state.orders.length === 0) {
      list.innerHTML = `
        <div class="bg-white rounded-xl p-10 text-center border border-[#E6DDD2]">
          <p class="font-editorial text-lg font-semibold">Nenhum pedido ou orçamento recebido ainda</p>
          <p class="text-xs text-[#6E4B3A] mt-1">Os pedidos enviados pelo site serão listados aqui.</p>
        </div>
      `;
      return;
    }

    list.innerHTML = state.orders.map((ord) => {
      const itemsHtml = (ord.items || []).map((it) => {
        const details = Object.entries(it.customData || {}).map(([k, v]) => `${k}: ${v}`).join(' · ');
        return `<li class="text-xs text-[#3D1E10]"><strong>${it.quantity || 1}x ${it.name}</strong>${details ? ` (${details})` : ''}</li>`;
      }).join('');
      return `
        <div class="bg-white rounded-xl p-5 border border-[#E6DDD2] space-y-3">
          <div class="flex flex-wrap items-center justify-between gap-2">
            <div>
              <span class="text-[11px] font-semibold px-2 py-0.5 rounded ${ord.type === 'online' ? 'bg-[#FCEBF1] text-[#B81F57]' : 'bg-[#F3EDE4] text-[#6E4B3A]'}">
                ${ord.type === 'online' ? 'Pedido Online' : 'Orçamento'} · ${ord.id}
              </span>
              <h3 class="font-semibold text-sm mt-1">${ord.clientName} — ${ord.clientPhone}</h3>
              <p class="text-xs text-[#6E4B3A]">Entrega/Região: ${ord.delivery}</p>
            </div>
            <select data-order-status="${ord.id}" class="px-3 py-1.5 rounded-lg bg-[#FAF7F2] border border-[#E6DDD2] text-xs font-semibold">
              ${['Novo', 'Em Produção', 'Pronto', 'Entregue'].map((s) => `<option value="${s}" ${ord.status === s ? 'selected' : ''}>${s}</option>`).join('')}
            </select>
          </div>
          <ul class="list-disc pl-5 space-y-1">${itemsHtml}</ul>
        </div>
      `;
    }).join('');

    list.querySelectorAll('[data-order-status]').forEach((sel) => {
      sel.addEventListener('change', () => {
        const ord = state.orders.find((o) => o.id === sel.getAttribute('data-order-status'));
        if (ord) {
          ord.status = sel.value;
          Store.saveState(state);
        }
      });
    });
  }

  function renderGallery() {
    const list = document.getElementById('admin-gallery-list');
    if (!list) return;
    list.innerHTML = state.gallery.map((g) => `
      <div class="bg-white rounded-xl p-4 border border-[#E6DDD2] flex flex-col justify-between gap-3">
        <div>
          <span class="text-[11px] font-semibold text-[#D92B6B]">${Store.getCategoryMeta(g.category).label}</span>
          <h4 class="font-semibold text-sm mt-1">${g.title}</h4>
          <p class="text-xs text-[#6E4B3A] mt-1">${g.caption}</p>
        </div>
        <button type="button" data-del-gal="${g.id}" class="text-xs font-semibold text-red-700 bg-red-50 py-1.5 rounded-lg cursor-pointer">Remover</button>
      </div>
    `).join('');

    list.querySelectorAll('[data-del-gal]').forEach((b) => {
      b.addEventListener('click', () => {
        state.gallery = state.gallery.filter((x) => x.id !== b.getAttribute('data-del-gal'));
        Store.saveState(state);
        renderAll();
      });
    });
  }

  document.getElementById('add-product-form')?.addEventListener('submit', (e) => {
    e.preventDefault();
    const fd = new FormData(e.target);
    const priceVal = parseFloat(fd.get('price'));
    state.products.unshift({
      id: 'prod-' + Date.now(),
      name: fd.get('name'),
      category: fd.get('category'),
      orderType: fd.get('orderType'),
      price: !isNaN(priceVal) && priceVal > 0 ? priceVal : null,
      priceLabel: 'Preço a definir',
      shortDesc: fd.get('shortDesc'),
      productionTime: fd.get('productionTime') || 'A combinar',
      imageUrl: fd.get('imageUrl') || '',
      modelUrl: fd.get('modelUrl') || '',
      active: true,
      fields: [
        { id: 'personalizacao', label: 'Detalhes da personalização', type: 'text', placeholder: 'Nome, tema ou cor', required: true }
      ]
    });
    Store.saveState(state);
    e.target.reset();
    renderAll();
  });

  document.getElementById('add-gallery-form')?.addEventListener('submit', (e) => {
    e.preventDefault();
    const fd = new FormData(e.target);
    state.gallery.unshift({
      id: 'gal-' + Date.now(),
      title: fd.get('title'),
      category: fd.get('category'),
      imageUrl: fd.get('imageUrl') || '',
      caption: fd.get('caption')
    });
    Store.saveState(state);
    e.target.reset();
    renderAll();
  });

  document.getElementById('reset-demo-btn')?.addEventListener('click', () => {
    state = Store.resetState();
    renderAll();
  });

  function renderAll() {
    renderStats();
    renderProducts();
    renderOrders();
    renderGallery();
  }
})();
