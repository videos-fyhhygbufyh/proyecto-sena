(function () {
    'use strict';

   
    const qs = (s) => document.querySelector(s);
    const qsa = (s) => Array.from(document.querySelectorAll(s));
    const load = (k) => {
      try { return JSON.parse(localStorage.getItem(k) || '[]'); } catch (e) { return []; }
    };
    const save = (k, v) => localStorage.setItem(k, JSON.stringify(v));
    const loadSession = (k) => {
      try { return JSON.parse(sessionStorage.getItem(k) || '[]'); } catch (e) { return []; }
    };
    const saveSession = (k, v) => sessionStorage.setItem(k, JSON.stringify(v));
    const nowISO = () => new Date().toISOString();
    const nowTs = () => Date.now();
    const genId = () => 'id_' + Math.random().toString(36).slice(2, 9);
    const fmtMoney = (n) => '$' + Number(n || 0).toLocaleString('es-CO', { minimumFractionDigits: 0 });
    const escapeHtml = (str) => String(str || '').replace(/[&<>"'\n]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;', '\n': ' ' }[c] || ''));
    const formatDate = (ts) => {
      const d = new Date(Number(ts) || 0);
      return d.toLocaleString();
    };

    /* ---------- Keys & Expiration ---------- */
    const K = {
      users: 'lt_users_v3',
      products: 'lt_products_v3',
      clients: 'lt_clients_v3',
      sales: 'lt_sales_v3',
      orders: 'lt_orders_v3',
      providers: 'lt_providers_v3',
      activity: 'lt_activity_v3',
      tickets: 'lt_tickets_v3',
      current: 'lt_current_v3',
      tickets_session: 'lt_tickets_session_v3'
    };

    const EXP = {
      activity: 20 * 60 * 1000,   // 20 minutes
      users: 60 * 60 * 1000,      // 1 hour
      clients: 60 * 60 * 1000,    // 1 hour
      providers: 60 * 60 * 1000,  // 1 hour
      sales: 30 * 60 * 1000,      // 30 minutes
      orders: 30 * 60 * 1000,     // 30 minutes
      tickets: 30 * 60 * 1000     // 30 minutes
    };

    const PURGE_INTERVAL_MS = 60 * 1000; //  minute


    (function seed() {
      if (!load(K.users).length) {
        save(K.users, [{
          id: genId(),
          name: 'Admin Lyon',
          email: 'admin@lyon.com',
          pass: btoa('admin123'),
          role: 'Administrador',
          phone: '',
          created: nowISO()
        }]);
      }

      if (!load(K.products).length) {
        save(K.products, [
          { id: genId(), name: 'GPU X200', desc: 'Tarjeta gráfica 8GB', price: 1200000, cost: 800000, qty: 5, min: 2, created: nowISO() },
          { id: genId(), name: 'Intel i7 13700', desc: 'Procesador 12 núcleos', price: 850000, cost: 600000, qty: 3, min: 2, created: nowISO() },
          { id: genId(), name: 'RAM 16GB DDR4', desc: 'Kit 2x8GB', price: 220000, cost: 140000, qty: 10, min: 3, created: nowISO() },
          // 3 electrodomésticos 
          { id: genId(), name: 'Nevera 300L LG', desc: 'Refrigerador 300L ahorro energético', price: 2500000, cost: 1800000, qty: 4, min: 2, created: nowISO() },
          { id: genId(), name: 'Lavadora 18kg Samsung', desc: 'Lavadora automática 18kg', price: 1900000, cost: 1400000, qty: 3, min: 2, created: nowISO() },
          { id: genId(), name: 'Microondas 1200W Challenger', desc: 'Microondas 1200W digital', price: 480000, cost: 320000, qty: 5, min: 2, created: nowISO() },
          // 3 additional 
          { id: genId(), name: 'Aire acondicionado Whirlpool 12000 BTU', desc: 'Split frío/calor 12000 BTU', price: 1800000, cost: 1250000, qty: 6, min: 2, created: nowISO() },
          { id: genId(), name: 'Televisor LG 55\" 4K Smart TV', desc: 'Smart TV 55 pulgadas 4K', price: 3200000, cost: 2200000, qty: 2, min: 1, created: nowISO() },
          { id: genId(), name: 'Barra de sonido Sony 2.1', desc: 'Barra de sonido con subwoofer', price: 650000, cost: 420000, qty: 7, min: 2, created: nowISO() }
        ]);
      }

      if (!load(K.clients).length) save(K.clients, []);
      if (!load(K.sales).length) save(K.sales, []);
      if (!load(K.orders).length) save(K.orders, []);
      if (!load(K.providers).length) save(K.providers, []);
      if (!load(K.activity).length) save(K.activity, []);
      if (!loadSession(K.tickets_session).length) saveSession(K.tickets_session, []);
    })();

    function cleanExpired() {
      const now = nowTs();

      // Actividad (20 min)
      try {
        let act = load(K.activity) || [];
        act = act.filter(a => a && a.ts && (now - Number(a.ts) <= EXP.activity));
        save(K.activity, act);
      } catch (e) {  }

      // Usarios (1H)
      try {
        let users = load(K.users) || [];
        users = users.filter(u => {
          if (!u) return false;
          if (u.email === 'admin@lyon.com') return true;
          if (!u.created) return false;
          return (now - new Date(u.created).getTime()) <= EXP.users;
        });
        save(K.users, users);
      } catch (e) { }

      // Clientes (1H)
      try {
        let cl = load(K.clients) || [];
        cl = cl.filter(c => {
          if (!c) return false;
          const t = c.created || c.date || null;
          if (!t) return false;
          return (now - new Date(t).getTime()) <= EXP.clients;
        });
        save(K.clients, cl);
      } catch (e) { }

      // Proeedores (1H)
      try {
        let prov = load(K.providers) || [];
        prov = prov.filter(p => {
          if (!p) return false;
          const t = p.created || p.date || null;
          if (!t) return false;
          return (now - new Date(t).getTime()) <= EXP.providers;
        });
        save(K.providers, prov);
      } catch (e) { }

      //  temporizadores
      try {
        let sales = load(K.sales) || [];
        sales = sales.filter(s => s && s.date && (now - new Date(s.date).getTime()) <= EXP.sales);
        save(K.sales, sales);
      } catch (e) { }

  
      try {
        let orders = load(K.orders) || [];
        orders = orders.filter(o => o && o.date && (now - new Date(o.date).getTime()) <= EXP.orders);
        save(K.orders, orders);
      } catch (e) { }

     
      try {
        let tks = loadSession(K.tickets_session) || [];
        tks = tks.filter(t => t && t.ts && (now - Number(t.ts) <= EXP.tickets));
        saveSession(K.tickets_session, tks);
      } catch (e) { }

      // Update UI
      renderActivity();
    }

    cleanExpired();
    setInterval(cleanExpired, PURGE_INTERVAL_MS);

    /*Actividad logging*/
    function logActivity(txt) {
      const a = load(K.activity) || [];
      a.unshift({ ts: nowTs(), t: nowISO(), txt: String(txt || '') });
      if (a.length > 200) a.length = 200;
      save(K.activity, a);
      renderActivity();
    }

   
    qs('#btnTabLogin').addEventListener('click', () => {
      qs('#formLogin').style.display = '';
      qs('#formRegister').style.display = 'none';
      qs('#btnTabLogin').classList.add('active');
      qs('#btnTabRegister').classList.remove('active');
    });

    qs('#btnTabRegister').addEventListener('click', () => {
      qs('#formLogin').style.display = 'none';
      qs('#formRegister').style.display = '';
      qs('#btnTabRegister').classList.add('active');
      qs('#btnTabLogin').classList.remove('active');
    });

    // validaciones
    const phoneInput = qs('#regPhone');
    if (phoneInput) {
      phoneInput.addEventListener('keydown', (e) => {
       
        if (['Backspace', 'Delete', 'ArrowLeft', 'ArrowRight', 'Tab'].includes(e.key)) return;
       
        if (!/^\d$/.test(e.key)) e.preventDefault();
      });
  
      phoneInput.addEventListener('paste', (e) => {
        const txt = (e.clipboardData || window.clipboardData).getData('text');
        if (!/^\d+$/.test(txt)) e.preventDefault();
      });
    }

    const nameInput = qs('#regName');
    if (nameInput) {
      nameInput.addEventListener('keydown', (e) => {
        // allow letters, spaces, backspace, arrows, tab
        if (['Backspace', 'Delete', 'ArrowLeft', 'ArrowRight', 'Tab', ' '].includes(e.key)) return;
        if (!/^[A-Za-zÁÉÍÓÚáéíóúñÑ]$/.test(e.key)) e.preventDefault();
      });
    }

    // registrar y login
    qs('#formRegister').addEventListener('submit', (e) => {
      e.preventDefault();
      const name = qs('#regName').value.trim();
      const email = qs('#regEmail').value.trim().toLowerCase();
      const phone = qs('#regPhone').value.trim();
      const pass = qs('#regPass').value;
      const role = qs('#regRole').value;

      // basica validacion
      if (!name || !email || !pass || !role) return alert('Por favor, completa todos los campos requeridos.');
      if (!/^[A-Za-zÁÉÍÓÚáéíóúñÑ ]+$/.test(name)) return alert('El nombre solo puede contener letras y espacios.');
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return alert('Correo inválido.');
      if (!/^[0-9]{7,15}$/.test(phone)) return alert('Teléfono inválido. Usa solo números (7-15 dígitos).');
      if (pass.length < 6) return alert('La contraseña debe tener al menos 6 caracteres.');

      const users = load(K.users) || [];
      if (users.find(u => u.email === email)) return alert('Este correo electrónico ya está registrado.');

      const user = { id: genId(), name, email, phone, pass: btoa(pass), role, created: nowISO() };
      users.push(user);
      save(K.users, users);
      logActivity('Nuevo registro: ' + email + ' (' + role + ')');
      localStorage.setItem(K.current, JSON.stringify(user));
      renderDashboardFor(user);
    });

    qs('#formLogin').addEventListener('submit', (e) => {
      e.preventDefault();
      const email = qs('#loginEmail').value.trim().toLowerCase();
      const pass = btoa(qs('#loginPass').value);
      if (!email || !qs('#loginPass').value) return alert('Completa email y contraseña.');
      const users = load(K.users) || [];
      const user = users.find(u => u.email === email && u.pass === pass);
      if (!user) return alert('Correo o contraseña incorrectos.');
      localStorage.setItem(K.current, JSON.stringify(user));
      logActivity('Inicio de sesión: ' + email);
      renderDashboardFor(user);
    });

    qs('#btnLogout').addEventListener('click', () => {
      const cu = getCurrent();
      if (cu) logActivity('Cierre de sesión: ' + cu.email);
      localStorage.removeItem(K.current);
      try { saveSession(K.tickets_session, []); } catch (e) { }
      qs('#dashboard').style.display = 'none';
      qs('#homeView').style.display = '';
    });

    function getCurrent() {
      try { return JSON.parse(localStorage.getItem(K.current) || 'null'); } catch (e) { return null; }
    }

   
    function renderActivity() {
      const arr = (load(K.activity) || []).slice(0, 40);
      const div = qs('#activityList');
      if (!div) return;
      if (!arr.length) { div.innerHTML = '<small class="text-muted">Sin actividad</small>'; return; }
      div.innerHTML = arr.map(a => '<div class="mb-1"><small>' + escapeHtml(formatDate(a.ts)) + ' — ' + escapeHtml(a.txt) + '</small></div>').join('');
    }

    // definicion de los modulos
  const modulesByRole = {
  'Administrador': ['Resumen de empresa', 'Gestión de usuarios', 'Productos', 'Inventario', 'Reportes', 'Proveedores'],
  'Empleado': ['Ventas', 'Clientes', 'Devoluciones', 'Productos'],
  'Logística': ['Pedidos', 'Etiquetas', 'Recibos', 'Proveedores'],
  'Cliente': ['Tienda', 'Mis compras', 'Soporte']
};


    qs('#btnProfile').addEventListener('click', () => viewPerfil());

    function renderDashboardFor(u) {
      qs('#homeView').style.display = 'none';
      qs('#dashboard').style.display = '';
      qs('#dashWelcome').textContent = 'Hola, ' + (u.name || '');
      const list = qs('#moduleList');
      list.innerHTML = '';
      const mods = modulesByRole[u.role] || [];
      mods.forEach(m => {
        const b = document.createElement('button');
        b.className = 'list-group-item list-group-item-action';
        b.textContent = m;
        b.addEventListener('click', () => openModule(m));
        list.appendChild(b);
      });
      const activityCard = qs('#activityCard');
      if (activityCard) activityCard.style.display = (u.role === 'Administrador') ? '' : 'none';
      openModule(mods[0] || 'Mis compras');
      if (u.role === 'Administrador') renderActivity();
    }

    function openModule(name) {
      const user = getCurrent();
      if (!user) return alert('No has iniciado sesión.');
      switch (name) {
        case 'Resumen de empresa': return viewResumen();
        case 'Gestión de usuarios': return viewUsuarios();
        case 'Productos': return viewProductos();
        case 'Inventario': return viewInventario();
        case 'Reportes': return viewReportes();
        case 'Proveedores': return viewProveedores();
        case 'Ventas': return viewVentas();
        case 'Clientes': return viewClientes();
        case 'Devoluciones': return viewDevoluciones();
        case 'Pedidos': return viewPedidos();
        case 'Etiquetas': return viewEtiquetas();
        case 'Recibos': return viewRecibos();
        case 'Mis compras': return viewMisCompras();
        case 'Soporte': return viewSoporte();
        case 'Tienda': return viewTienda();
        default:
          qs('#contentArea').innerHTML = '<div class="card p-3"><h5>' + escapeHtml(name) + '</h5><p>Este módulo está en construcción.</p></div>';
      }
    }

    /*Vista implementacion */

    function viewResumen() {
      const products = load(K.products) || [];
      const sales = load(K.sales) || [];
      const presupuesto = 20000000;
      const invValue = products.reduce((s, p) => s + (p.qty * (p.cost || 0)), 0);
      const ventasTot = sales.length;
      const avgMargin = products.length ? Math.round(products.reduce((s, p) => s + (((p.price - (p.cost || 0)) / (p.price || 1)) * 100 || 0), 0) / products.length) : 0;

      let html = '<div class="card p-3">';
      html += '<h5 class="fw-bold">Resumen de la empresa</h5>';
      html += '<div class="row mt-3">';
      html += '<div class="col-md-3"><div class="card p-2"><small class="text-muted">Presupuesto</small><div><strong>' + fmtMoney(presupuesto) + '</strong></div></div></div>';
      html += '<div class="col-md-3"><div class="card p-2"><small class="text-muted">Valor inventario</small><div><strong>' + fmtMoney(invValue) + '</strong></div></div></div>';
      html += '<div class="col-md-3"><div class="card p-2"><small class="text-muted">Ventas totales</small><div><strong>' + ventasTot + '</strong></div></div></div>';
      html += '<div class="col-md-3"><div class="card p-2"><small class="text-muted">Margen promedio</small><div><strong>' + (isNaN(avgMargin) ? '0' : avgMargin + '%') + '</strong></div></div></div>';
      html += '</div>';
      html += '<div class="mt-3"><h6>Productos con bajo stock</h6><ul>';
      const low = products.filter(p => p.qty <= (p.min || 3));
      if (!low.length) html += '<li><small class="text-muted">Ninguno</small></li>';
      else low.forEach(p => { html += '<li>' + escapeHtml(p.name) + ' — Cantidad: ' + (p.qty || 0) + '</li>'; });
      html += '</ul></div>';
      html += '</div>';

      qs('#contentArea').innerHTML = html;
    }

    function viewUsuarios() {
      const users = load(K.users) || [];
      let html = '<div class="card p-3"><div class="d-flex justify-content-between"><h5 class="fw-bold">Gestión de usuarios</h5><div><button id="btnAddUser" class="btn btn-primary btn-sm">Nuevo usuario</button></div></div>';
      html += '<div class="table-responsive mt-2"><table class="table"><thead><tr><th>Nombre</th><th>Correo</th><th>Rol</th><th>Teléfono</th><th>Creación</th><th>Acciones</th></tr></thead><tbody>';
      users.forEach(u => {
        html += '<tr data-id="' + escapeHtml(u.id) + '"><td>' + escapeHtml(u.name) + '</td><td>' + escapeHtml(u.email) + '</td><td>' + escapeHtml(u.role) + '</td><td>' + escapeHtml(u.phone || '-') + '</td><td>' + escapeHtml(u.created ? new Date(u.created).toLocaleString() : '') + '</td><td><button class="btn btn-sm btn-outline-primary btn-edit">Editar</button> <button class="btn btn-sm btn-outline-danger btn-del">Eliminar</button></td></tr>';
      });
      html += '</tbody></table></div></div>';
      qs('#contentArea').innerHTML = html;

      qs('#btnAddUser').addEventListener('click', () => {
        const name = prompt('Nombre completo'); if (!name) return;
        const email = prompt('Correo electrónico'); if (!email) return;
        const role = prompt('Rol (Administrador, Empleado, Logística, Cliente)', 'Empleado') || 'Empleado';
        const pass = prompt('Contraseña', '1234') || '1234';
        const usersArr = load(K.users) || [];
        if (usersArr.find(u => u.email === email)) return alert('Este correo ya está en uso.');
        usersArr.push({ id: genId(), name, email, role, pass: btoa(pass), phone: '', created: nowISO() });
        save(K.users, usersArr);
        logActivity('Usuario creado: ' + email);
        viewUsuarios();
      });

      qsa('.btn-del').forEach(b => b.addEventListener('click', e => {
        const id = e.target.closest('tr').dataset.id;
        if (!confirm('¿Estás seguro de eliminar este usuario?')) return;
        let arr = load(K.users).filter(x => x.id !== id);
        save(K.users, arr);
        logActivity('Usuario eliminado: ' + id);
        viewUsuarios();
      }));

      qsa('.btn-edit').forEach(b => b.addEventListener('click', e => {
        const id = e.target.closest('tr').dataset.id;
        const arr = load(K.users);
        const u = arr.find(x => x.id === id);
        if (!u) return;
        const name = prompt('Nombre', u.name);
        if (name === null) return;
        u.name = name || u.name;
        u.role = prompt('Rol', u.role) || u.role;
        save(K.users, arr);
        logActivity('Usuario editado: ' + (u.email || id));
        viewUsuarios();
      }));
    }

    function viewProductos() {
      const products = load(K.products) || [];
      let html = '<div class="card p-3"><div class="d-flex justify-content-between"><h5 class="fw-bold">Productos</h5><div><button id="btnNewProd" class="btn btn-primary btn-sm">Nuevo producto</button></div></div>';
      html += '<div class="table-responsive mt-2"><table class="table"><thead><tr><th>Nombre</th><th>Descripción</th><th>Precio</th><th>Stock</th><th>Acciones</th></tr></thead><tbody>';
      products.forEach(p => {
        html += '<tr data-id="' + escapeHtml(p.id) + '"><td>' + escapeHtml(p.name) + '</td><td>' + escapeHtml(p.desc || '-') + '</td><td>' + fmtMoney(p.price) + '</td><td>' + (p.qty || 0) + '</td><td><button class="btn btn-sm btn-outline-primary btn-edit">Editar</button> <button class="btn btn-sm btn-outline-danger btn-del">Eliminar</button></td></tr>';
      });
      html += '</tbody></table></div></div>';
      qs('#contentArea').innerHTML = html;

      qs('#btnNewProd').addEventListener('click', () => {
        const name = prompt('Nombre del producto'); if (!name) return;
        const desc = prompt('Descripción', '') || '';
        const price = Number(prompt('Precio de venta', '0') || 0);
        const qty = Number(prompt('Cantidad inicial', '0') || 0);
        const min = Number(prompt('Stock mínimo', '3') || 3);
        const arr = load(K.products);
        arr.push({ id: genId(), name, desc, price, cost: 0, qty, min, created: nowISO() });
        save(K.products, arr);
        logActivity('Producto creado: ' + name);
        viewProductos();
      });

      qsa('.btn-del').forEach(b => b.addEventListener('click', e => {
        const id = e.target.closest('tr').dataset.id;
        if (!confirm('¿Estás seguro de eliminar este producto?')) return;
        let arr = load(K.products).filter(x => x.id !== id);
        save(K.products, arr);
        logActivity('Producto eliminado: ' + id);
        viewProductos();
      }));

      qsa('.btn-edit').forEach(b => b.addEventListener('click', e => {
        const id = e.target.closest('tr').dataset.id;
        const arr = load(K.products);
        const p = arr.find(x => x.id === id);
        if (!p) return;
        const name = prompt('Nombre', p.name);
        if (name === null) return;
        p.name = name || p.name;
        p.desc = prompt('Descripción', p.desc) || p.desc;
        p.price = Number(prompt('Precio', p.price) || p.price);
        p.qty = Number(prompt('Stock', p.qty) || p.qty);
        p.min = Number(prompt('Stock mínimo', p.min || 3) || p.min);
        save(K.products, arr);
        logActivity('Producto editado: ' + p.name);
        viewProductos();
      }));
    }

    function viewInventario() {
      const products = load(K.products) || [];
      let html = '<div class="card p-3"><h5 class="fw-bold">Inventario</h5><div class="table-responsive"><table class="table"><thead><tr><th>Producto</th><th>Stock</th><th>Mínimo</th><th>Acciones</th></tr></thead><tbody>';
      products.forEach(p => {
        html += '<tr data-id="' + escapeHtml(p.id) + '"><td>' + escapeHtml(p.name) + '</td><td><input class="form-control form-control-sm qty-input" value="' + (p.qty || 0) + '" type="number" min="0"></td><td>' + (p.min || 3) + '</td><td><button class="btn btn-sm btn-primary btn-update">Aplicar</button> <button class="btn btn-sm btn-outline-secondary btn-history">Historial</button></td></tr>';
      });
      html += '</tbody></table></div></div>';
      qs('#contentArea').innerHTML = html;

      qsa('.btn-update').forEach(b => b.addEventListener('click', e => {
        const tr = e.target.closest('tr');
        const id = tr.dataset.id;
        const newQty = Number(tr.querySelector('.qty-input').value || 0);
        if (isNaN(newQty) || newQty < 0) return alert('Cantidad inválida.');
        const arr = load(K.products);
        const idx = arr.findIndex(x => x.id === id);
        if (idx === -1) return;
        arr[idx].qty = newQty;
        save(K.products, arr);
        logActivity('Inventario actualizado: ' + arr[idx].name + ' → ' + newQty + ' unidades');
        viewInventario();
      }));

      qsa('.btn-history').forEach(b => b.addEventListener('click', () => alert('Historial de movimientos aún no disponible en esta versión.')));
    }

    function viewReportes() {
      const sales = load(K.sales) || [];
      let html = '<div class="card p-3"><h5 class="fw-bold">Reportes</h5>';
      html += '<div class="row g-2"><div class="col-md-4"><label>Desde</label><input id="repFrom" type="date" class="form-control"></div>';
      html += '<div class="col-md-4"><label>Hasta</label><input id="repTo" type="date" class="form-control"></div>';
      html += '<div class="col-md-4 d-flex align-items-end"><button id="btnGenRep" class="btn btn-primary">Generar reporte</button></div></div>';
      html += '<div id="repArea" class="mt-3"></div></div>';
      qs('#contentArea').innerHTML = html;

      qs('#btnGenRep').addEventListener('click', () => {
        const f = qs('#repFrom').value;
        const t = qs('#repTo').value;
        let filtered = sales.slice();
        if (f) filtered = filtered.filter(s => s.date && s.date >= f);
        if (t) filtered = filtered.filter(s => s.date && s.date <= (t + 'T23:59:59.999Z'));
        if (!filtered.length) return qs('#repArea').innerHTML = '<small class="text-muted">No hay información para los parámetros seleccionados</small>';

        let h = '<div class="table-responsive"><table class="table"><thead><tr><th>Factura</th><th>Cliente</th><th>Total</th><th>Fecha</th></tr></thead><tbody>';
        h += filtered.map(s => '<tr><td>' + escapeHtml(s.id || '') + '</td><td>' + escapeHtml(s.clientName || '-') + '</td><td>' + fmtMoney(s.total) + '</td><td>' + escapeHtml(new Date(s.date || '').toLocaleString()) + '</td></tr>').join('');
        h += '</tbody></table></div>';
        h += '<div style="margin-top:8px;"><button id="btnExportCSV" class="btn btn-sm btn-outline-primary">Exportar a CSV</button></div>';
        qs('#repArea').innerHTML = h;

        const btnExp = qs('#btnExportCSV');
        if (btnExp) btnExp.addEventListener('click', () => {
          const lines = ['Factura,Cliente,Total,Fecha'];
          filtered.forEach(s => {
            const client = (s.clientName || '').replace(/"/g, '""');
            lines.push([s.id || '', '"' + client + '"', s.total || 0, s.date || ''].join(','));
          });
          downloadText('reporte_ventas.csv', lines.join('\n'));
          logActivity('Reporte exportado (CSV)');
        });
      });
    }

    function viewProveedores() {
      const provs = load(K.providers) || [];
      let html = '<div class="card p-3"><div class="d-flex justify-content-between"><h5 class="fw-bold">Proveedores</h5><div><button id="btnNewProv" class="btn btn-primary btn-sm">Nuevo proveedor</button></div></div>';
      html += '<div class="table-responsive mt-2"><table class="table"><thead><tr><th>Nombre</th><th>Contacto</th><th>Productos</th><th>Acción</th></tr></thead><tbody>';
      provs.forEach(p => { html += '<tr data-id="' + escapeHtml(p.id) + '"><td>' + escapeHtml(p.name) + '</td><td>' + escapeHtml(p.contact || '-') + '</td><td>' + escapeHtml(p.items || '-') + '</td><td><button class="btn btn-sm btn-outline-danger btn-del">Eliminar</button></td></tr>'; });
      html += '</tbody></table></div></div>';
      qs('#contentArea').innerHTML = html;

      qs('#btnNewProv').addEventListener('click', () => {
        const name = prompt('Nombre del proveedor'); if (!name) return;
        const contact = prompt('Contacto', '') || '';
        const items = prompt('Productos ofrecidos', '') || '';
        const arr = load(K.providers);
        arr.push({ id: genId(), name, contact, items, created: nowISO() });
        save(K.providers, arr);
        logActivity('Proveedor creado: ' + name);
        viewProveedores();
      });

      qsa('.btn-del').forEach(b => b.addEventListener('click', e => {
        const id = e.target.closest('tr').dataset.id;
        if (!confirm('¿Deseas eliminar este proveedor?')) return;
        const arr = load(K.providers).filter(x => x.id !== id);
        save(K.providers, arr);
        logActivity('Proveedor eliminado: ' + id);
        viewProveedores();
      }));
    }

    function viewVentas() {
      const products = load(K.products) || [];
      const clients = load(K.clients) || [];
      let html = '<div class="card p-3"><h5 class="fw-bold">Registrar venta</h5><div class="row g-2">';
      html += '<div class="col-md-6"><label>Cliente</label><select id="saleClient" class="form-select"><option value="">Nuevo cliente</option>' + (clients.map(c => '<option value="' + escapeHtml(c.id) + '">' + escapeHtml(c.name) + ' (' + escapeHtml(c.email || '-') + ')</option>').join('')) + '</select></div>';
      html += '<div class="col-md-6"><label>Producto</label><select id="saleProduct" class="form-select">' + (products.map(p => '<option value="' + escapeHtml(p.id) + '">' + escapeHtml(p.name) + ' — stock ' + (p.qty || 0) + '</option>').join('')) + '</select></div>';
      html += '<div class="col-md-3"><label>Cantidad</label><input id="saleQty" type="number" class="form-control" value="1" min="1"></div>';
      html += '<div class="col-md-3 d-flex align-items-end"><button id="btnAddSale" class="btn btn-primary">Registrar venta</button></div>';
      html += '</div><hr><h6>Ventas recientes</h6><div id="salesList" class="mt-2 small"></div></div>';
      qs('#contentArea').innerHTML = html;

      renderSalesList();

      qs('#btnAddSale').addEventListener('click', () => {
        const prodId = qs('#saleProduct').value;
        const qty = Number(qs('#saleQty').value || 0);
        if (!prodId || qty <= 0) return alert('Por favor elige producto y cantidad válida.');
        const productsArr = load(K.products);
        const p = productsArr.find(x => x.id === prodId);
        if (!p) return alert('Producto no encontrado.');
        if (p.qty < qty) return alert('Stock insuficiente.');
        let clientId = qs('#saleClient').value;
        let clientName = 'Cliente nuevo';
        if (!clientId) {
          const name = prompt('Nombre del cliente', 'Cliente particular');
          if (!name) return;
          const email = prompt('Correo electrónico', '') || '';
          const clientsArr = load(K.clients);
          const newC = { id: genId(), name, email, created: nowISO() };
          clientsArr.push(newC);
          save(K.clients, clientsArr);
          clientId = newC.id;
          clientName = name;
        } else {
          const c = (load(K.clients) || []).find(x => x.id === clientId);
          clientName = c ? c.name : clientName;
        }
        const total = p.price * qty;
        const sale = { id: 'F-' + Math.floor(Math.random() * 90000 + 10000), clientId, clientName, items: [{ id: p.id, name: p.name, price: p.price, qty }], total, date: nowISO() };
        const salesArr = load(K.sales);
        salesArr.unshift(sale);
        save(K.sales, salesArr);
        p.qty -= qty;
        save(K.products, productsArr);
        logActivity('Venta registrada: ' + sale.id + ' — ' + clientName + ' — ' + fmtMoney(total));
        if (confirm('Venta registrada. ¿Deseas descargar el comprobante?')) {
          const txtLines = ['FACTURA ' + sale.id, 'Cliente: ' + sale.clientName, 'Items:'].concat(sale.items.map(i => ' - ' + i.name + ' x' + i.qty + ' = ' + fmtMoney(i.price * i.qty))).concat(['Total: ' + fmtMoney(sale.total)]);
          downloadText(sale.id + '.txt', txtLines.join('\n'));
        }
        renderSalesList();
        viewVentas();
      });
    }

    function renderSalesList() {
      const sales = (load(K.sales) || []).slice(0, 10);
      const el = qs('#salesList');
      if (!el) return;
      if (!sales.length) { el.innerHTML = '<small class="text-muted">Sin ventas registradas</small>'; return; }
      el.innerHTML = sales.map(s => '<div>' + escapeHtml(s.id) + ' — ' + escapeHtml(s.clientName || '-') + ' — ' + fmtMoney(s.total) + ' — ' + escapeHtml(new Date(s.date || '').toLocaleString()) + '</div>').join('');
    }

    function viewClientes() {
      const clients = load(K.clients) || [];
      let html = '<div class="card p-3"><div class="d-flex justify-content-between"><h5 class="fw-bold">Clientes</h5><div><button id="btnNewClient" class="btn btn-primary btn-sm">Nuevo cliente</button></div></div>';
      html += '<div class="table-responsive mt-2"><table class="table"><thead><tr><th>Nombre</th><th>Correo</th><th>Teléfono</th><th>Acciones</th></tr></thead><tbody>';
      clients.forEach(c => html += '<tr data-id="' + escapeHtml(c.id) + '"><td>' + escapeHtml(c.name) + '</td><td>' + escapeHtml(c.email || '-') + '</td><td>' + escapeHtml(c.phone || '-') + '</td><td><button class="btn btn-sm btn-outline-primary btn-edit">Editar</button> <button class="btn btn-sm btn-outline-danger btn-del">Eliminar</button></td></tr>');
      html += '</tbody></table></div></div>';
      qs('#contentArea').innerHTML = html;

      qs('#btnNewClient').addEventListener('click', () => {
        const name = prompt('Nombre completo'); if (!name) return;
        const email = prompt('Correo electrónico', '') || '';
        const phone = prompt('Teléfono', '') || '';
        const arr = load(K.clients);
        arr.push({ id: genId(), name, email, phone, created: nowISO() });
        save(K.clients, arr);
        logActivity('Cliente creado: ' + name);
        viewClientes();
      });

      qsa('.btn-del').forEach(b => b.addEventListener('click', e => {
        const id = e.target.closest('tr').dataset.id;
        if (!confirm('¿Seguro que deseas eliminar este cliente?')) return;
        const arr = load(K.clients).filter(x => x.id !== id);
        save(K.clients, arr);
        logActivity('Cliente eliminado: ' + id);
        viewClientes();
      }));

      qsa('.btn-edit').forEach(b => b.addEventListener('click', e => {
        const id = e.target.closest('tr').dataset.id;
        const arr = load(K.clients);
        const c = arr.find(x => x.id === id);
        if (!c) return;
        const name = prompt('Nombre', c.name); if (name === null) return;
        c.name = name || c.name;
        c.email = prompt('Correo electrónico', c.email) || c.email;
        c.phone = prompt('Teléfono', c.phone) || c.phone;
        save(K.clients, arr);
        logActivity('Cliente editado: ' + c.name);
        viewClientes();
      }));
    }

    function viewDevoluciones() {
      const sales = load(K.sales) || [];
      let html = '<div class="card p-3"><h5 class="fw-bold">Devoluciones</h5>';
      html += '<div class="mb-2"><label>Factura</label><select id="devSale" class="form-select"><option value="">Selecciona una factura</option>' + sales.map(s => '<option value="' + escapeHtml(s.id) + '">' + escapeHtml(s.id) + ' — ' + escapeHtml(s.clientName) + '</option>').join('') + '</select></div>';
      html += '<div id="devItems"></div><div class="mt-2"><button id="btnDoDev" class="btn btn-primary">Registrar devolución</button></div></div>';
      qs('#contentArea').innerHTML = html;

      qs('#devSale').addEventListener('change', () => {
        const id = qs('#devSale').value;
        const s = (load(K.sales) || []).find(x => x.id === id);
        if (!s) { qs('#devItems').innerHTML = ''; return; }
        qs('#devItems').innerHTML = s.items.map((it, i) => '<div><label><input type="radio" name="devItem" value="' + i + '"> ' + escapeHtml(it.name) + ' x' + it.qty + '</label></div>').join('');
      });

      qs('#btnDoDev').addEventListener('click', () => {
        const id = qs('#devSale').value;
        const sel = document.querySelector('input[name="devItem"]:checked');
        if (!id || !sel) return alert('Selecciona una factura e ítem.');
        const itemIndex = Number(sel.value);
        const salesArr = load(K.sales);
        const s = salesArr.find(x => x.id === id);
        if (!s) return alert('Factura no encontrada.');
        const it = s.items[itemIndex];
        const qty = Number(prompt('Cantidad a devolver', '1') || 0);
        if (qty <= 0 || qty > it.qty) return alert('Cantidad inválida.');
        const products = load(K.products);
        const p = products.find(x => x.id === it.id);
        if (p) p.qty += qty;
        save(K.products, products);
        logActivity('Devolución registrada: ' + id + ' — ' + it.name + ' x' + qty);
        alert('Devolución registrada y stock actualizado.');
        viewDevoluciones();
      });
    }

    function viewPedidos() {
      const orders = load(K.orders) || [];
      let html = '<div class="card p-3"><div class="d-flex justify-content-between"><h5 class="fw-bold">Pedidos</h5><div><button id="btnNewOrder" class="btn btn-primary btn-sm">Nuevo pedido</button></div></div>';
      html += '<div class="mt-2 table-responsive"><table class="table"><thead><tr><th>ID</th><th>Cliente</th><th>Estado</th><th>Acción</th></tr></thead><tbody>';
      orders.forEach(o => { html += '<tr data-id="' + escapeHtml(o.id) + '"><td>' + escapeHtml(o.id) + '</td><td>' + escapeHtml(o.client || '-') + '</td><td>' + escapeHtml(o.status) + '</td><td><button class="btn btn-sm btn-outline-primary btn-update">Actualizar</button></td></tr>'; });
      html += '</tbody></table></div></div>';
      qs('#contentArea').innerHTML = html;

      qs('#btnNewOrder').addEventListener('click', () => {
        const id = 'P-' + Math.floor(Math.random() * 90000 + 10000);
        const arr = load(K.orders);
        arr.unshift({ id, client: 'Cliente demo', status: 'Preparando', date: nowISO() });
        save(K.orders, arr);
        logActivity('Pedido creado: ' + id);
        viewPedidos();
      });

      qsa('.btn-update').forEach(b => b.addEventListener('click', e => {
        const id = e.target.closest('tr').dataset.id;
        const arr = load(K.orders);
        const o = arr.find(x => x.id === id);
        if (!o) return;
        const newS = prompt('Estado (Preparando, Enviado, Entregado)', o.status);
        if (!newS) return;
        o.status = newS;
        save(K.orders, arr);
        logActivity('Pedido actualizado: ' + id + ' → ' + newS);
        viewPedidos();
      }));
    }

    function viewEtiquetas() {
      const orders = load(K.orders) || [];
      let html = '<div class="card p-3"><h5 class="fw-bold">Etiquetas</h5>';
      html += '<div class="mb-2"><select id="selOrderLabel" class="form-select"><option value="">Selecciona un pedido</option>' + orders.map(o => '<option value="' + escapeHtml(o.id) + '">' + escapeHtml(o.id) + ' — ' + escapeHtml(o.status) + '</option>').join('') + '</select></div>';
      html += '<button id="btnGenLabel" class="btn btn-primary">Generar etiqueta (TXT)</button></div>';
      qs('#contentArea').innerHTML = html;

      qs('#btnGenLabel').addEventListener('click', () => {
        const pid = qs('#selOrderLabel').value;
        if (!pid) return alert('Selecciona un pedido.');
        const label = 'ETIQUETA\nPedido: ' + pid + '\nTracking: TRK-' + Math.floor(Math.random() * 900000);
        downloadText(pid + '_etiqueta.txt', label);
        logActivity('Etiqueta generada: ' + pid);
      });
    }


    function viewRecibos() {
      const orders = (load(K.orders) || []).filter(o => o.status && o.status.toLowerCase().includes('entregado'));
      let html = '<div class="card p-3"><h5 class="fw-bold">Recibos de entrega</h5>';
      html += '<div class="mb-2"><select id="selRec" class="form-select"><option value="">Selecciona entregado</option>' + orders.map(o => '<option value="' + escapeHtml(o.id) + '">' + escapeHtml(o.id) + '</option>').join('') + '</select></div>';
      html += '<button id="btnPrintRec" class="btn btn-primary">Descargar recibo</button></div>';
      qs('#contentArea').innerHTML = html;

      qs('#btnPrintRec').addEventListener('click', () => {
        const id = qs('#selRec').value;
        if (!id) return alert('Selecciona un pedido.');
        const txt = 'RECIBO DE ENTREGA\nPedido: ' + id + '\nFecha: ' + new Date().toLocaleString() + '\nFirma: ____________________';
        downloadText(id + '_recibo.txt', txt);
        logActivity('Recibo generado: ' + id);
      });
    }


(function removeTrashProduct() {
  let prods = load(K.products) || [];

 
  prods = prods.filter(p =>
    !p.name ||
    (p.name.trim() !== "wdasdadad" &&
     p.desc.trim() !== "dadadsad" &&
     p.price !== 0 &&
     p.qty !== null)
  );

  save(K.products, prods);
})();


function viewTienda() {
  const products = load(K.products) || [];
  let html = '<div class="card p-3"><h5 class="fw-bold">Tienda Lyon</h5>';

  if (!products.length) {
    html += '<p class="text-muted">No hay productos disponibles.</p></div>';
    qs('#contentArea').innerHTML = html;
    return;
  }

  html += '<div class="row g-3 mt-2">';
  
  products.forEach(p => {
    html += `
      <div class="col-md-4">
        <div class="card p-3 h-100">
          <h6 class="fw-bold">${escapeHtml(p.name)}</h6>
          <p class="small text-muted">${escapeHtml(p.desc || '')}</p>
          <p class="fw-bold">${fmtMoney(p.price)}</p>
          <p class="small">Stock: <strong>${p.qty}</strong></p>
          <button class="btn btn-primary btnBuy" data-id="${p.id}">Comprar</button>
        </div>
      </div>
    `;
  });

  html += '</div></div>';
  qs('#contentArea').innerHTML = html;

  
  qsa('.btnBuy').forEach(btn => {
    btn.addEventListener('click', () => {
      const pid = btn.dataset.id;
      const user = getCurrent();
      if (!user) return alert('No has iniciado sesión.');

      const productsArr = load(K.products);
      const p = productsArr.find(x => x.id === pid);
      if (!p) return alert('Producto no encontrado.');
      if (p.qty < 1) return alert('No hay stock disponible.');

    
      const sale = {
        id: 'F-' + Math.floor(Math.random() * 90000 + 10000),
        clientId: user.id,
        clientName: user.name,
        items: [{ id: p.id, name: p.name, price: p.price, qty: 1 }],
        total: p.price,
        date: nowISO()
      };

      const salesArr = load(K.sales);
      salesArr.unshift(sale);
      save(K.sales, salesArr);

      // descontar stock
      p.qty -= 1;
      save(K.products, productsArr);

      logActivity('Compra realizada en Tienda: ' + sale.id);

      alert('Compra realizada con éxito: ' + sale.id);
      viewTienda(); // refrescar productos
    });
  });
}


    function viewMisCompras() {
  const user = getCurrent();
  if (!user) return alert('No has iniciado sesión.');

  const sales = (load(K.sales) || []).filter(
    s => s.clientId === user.id || s.clientName === user.name
  );

  let html = '<div class="card p-3"><h5 class="fw-bold">Mis compras</h5>';

  if (!sales.length) {
    html += '<p class="text-muted">No tienes compras registradas.</p></div>';
    qs('#contentArea').innerHTML = html;
    return;
  }

  sales.forEach(s => {
    const dateTs = new Date(s.date).getTime();
    const canCancel = (Date.now() - dateTs) < (30 * 60 * 1000); // 30 min igual que expiración

    html += `
      <div class="mb-3 border-bottom pb-2">
        <strong>${escapeHtml(s.id)}</strong> — ${fmtMoney(s.total)} 
        <br><small class="text-muted">${escapeHtml(new Date(s.date).toLocaleString())}</small>
        <div class="mt-2 d-flex gap-2">

          <button data-id="${s.id}" class="btn btn-sm btn-outline-primary btn-download">
            Descargar factura
          </button>

          <button data-id="${s.id}" class="btn btn-sm btn-outline-secondary btn-track">
            Ver estado del envío
          </button>

          <button data-id="${s.id}" class="btn btn-sm btn-outline-warning btn-dev">
            Solicitar devolución
          </button>

          ${canCancel ? `
            <button data-id="${s.id}" class="btn btn-sm btn-outline-danger btn-cancel">
              Cancelar compra
            </button>
          ` : ''}
        </div>
      </div>
    `;
  });

  html += '</div>';
  qs('#contentArea').innerHTML = html;

  // logica de Descargar
  qsa('.btn-download').forEach(b => b.addEventListener('click', e => {
    const id = e.target.dataset.id;
    const s = (load(K.sales) || []).find(x => x.id === id);
    if (!s) return;
    const txt = [
      'FACTURA ' + s.id,
      'Cliente: ' + s.clientName,
      'Total: ' + fmtMoney(s.total),
      'Items:'
    ].concat(s.items.map(i => ` - ${i.name} x${i.qty} = ${fmtMoney(i.price * i.qty)}`));
    downloadText(s.id + '.txt', txt.join('\n'));
  }));

  //  Estado de envío POR EL MOMENTO
  qsa('.btn-track').forEach(b => b.addEventListener('click', e => {
    const estados = ['Procesando', 'Empacado', 'Enviado', 'En camino', 'Entregado'];
    const estado = estados[Math.floor(Math.random() * estados.length)];
    alert('Estado actual del envío: ' + estado);
  }));

  // === Solicitar devolución ===
  qsa('.btn-dev').forEach(b => b.addEventListener('click', e => {
    alert('Para devoluciones, usa el módulo “Devoluciones” en el menú.');
  }));

  // === Cancelar compra ===
  qsa('.btn-cancel').forEach(b => b.addEventListener('click', e => {
    const id = e.target.dataset.id;
    let arr = load(K.sales);
    const sale = arr.find(s => s.id === id);
    if (!sale) return;

    if (!confirm('¿Seguro que deseas cancelar esta compra?')) return;

    // devolver stock
    const products = load(K.products);
    sale.items.forEach(i => {
      const p = products.find(x => x.id === i.id);
      if (p) p.qty += i.qty;
    });
    save(K.products, products);

    // borrar venta
    arr = arr.filter(s => s.id !== id);
    save(K.sales, arr);

    logActivity('Compra cancelada: ' + id);

    alert('La compra fue cancelada.');
    viewMisCompras();
  }));
}


    function viewSoporte() {
      const tickets = loadSession(K.tickets_session) || [];
      let html = '<div class="card p-3"><h5 class="fw-bold">Soporte</h5><div class="mb-2"><textarea id="supText" class="form-control" rows="3" placeholder="Describe tu problema o duda..."></textarea></div><div><button id="btnSendSup" class="btn btn-primary">Enviar solicitud</button></div><hr><h6 class="fw-bold">Solicitudes recientes</h6><div id="ticketsArea">';
      if (!tickets.length) html += '<small class="text-muted">Sin solicitudes de soporte registradas.</small>';
      else tickets.slice().reverse().forEach(t => { html += '<div><strong>' + escapeHtml(t.from) + '</strong> — <small class="text-muted">' + escapeHtml(formatDate(t.ts)) + '</small><div>' + escapeHtml(t.msg) + '</div></div><hr>'; });
      html += '</div></div>';
      qs('#contentArea').innerHTML = html;

      const btn = qs('#btnSendSup');
      if (btn) btn.addEventListener('click', () => {
        const txt = qs('#supText').value.trim();
        if (!txt) return alert('Describe tu inconveniente o duda.');
        const u = getCurrent();
        if (!u) return alert('Inicia sesión para enviar soporte.');
        const arr = loadSession(K.tickets_session) || [];
        arr.push({ id: genId(), from: u.name, msg: txt, ts: nowTs(), t: nowISO() });
        saveSession(K.tickets_session, arr);
        logActivity('Soporte solicitado: ' + u.email);
        alert('Tu solicitud de soporte ha sido enviada.');
        viewSoporte();
      });
    }

    function viewPerfil() {
      const u = getCurrent();
      if (!u) return alert('No has iniciado sesión.');
      let html = '<div class="card p-3"><h5 class="fw-bold">Mi perfil</h5><p><strong>Nombre:</strong> ' + escapeHtml(u.name) + '<br><strong>Correo:</strong> ' + escapeHtml(u.email) + '<br><strong>Rol:</strong> ' + escapeHtml(u.role) + '</p><button id="btnEditProfile" class="btn btn-primary">Editar perfil</button></div>';
      qs('#contentArea').innerHTML = html;
      qs('#btnEditProfile').addEventListener('click', () => {
        const users = load(K.users);
        const idx = users.findIndex(x => x.email === u.email);
        if (idx === -1) return;
        const name = prompt('Editar nombre', users[idx].name);
        if (name === null) return;
        users[idx].name = name || users[idx].name;
        save(K.users, users);
        localStorage.setItem(K.current, JSON.stringify(users[idx]));
        logActivity('Perfil editado: ' + users[idx].email);
        renderDashboardFor(users[idx]);
      });
    }

    function downloadText(filename, content) {
      const blob = new Blob([content], { type: 'text/plain' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = filename;
      document.body.appendChild(a);
      a.click();
      a.remove();
      URL.revokeObjectURL(url);
    }

    
    document.addEventListener('DOMContentLoaded', () => {
      const cu = getCurrent();
      if (cu) renderDashboardFor(cu);
      renderActivity();
    });

  })();