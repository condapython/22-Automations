/* POS front end. Plain JavaScript, no build step. Talks to the API in src/app.js
   (or to window.POS_MOCK when the page runs as a stand-alone demo). */
(function () {
  'use strict';

  const KIOSK_RESET_SEC = 10;
  const KIOSK_FORM_SEC = 60;
  const app = document.getElementById('app');
  const bar = document.getElementById('bar');
  const screen = document.getElementById('screen');
  const toastEl = document.getElementById('toast');
  const S = {
    view: 'loading', token: null, session: null, config: {}, catalog: [], cart: {}, order: null, qr: null, tender: null,
    sales: [], report: null, reportDay: null, products: [], settings: null, busy: false, rewards: null, rewardsDone: null, customer: null, found: null, facing: false,
  };
  let pollTimer = null;
  let tickTimer = null;
  let toastTimer = null;

  // ---------- helpers ----------
  const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
  const cad = (cents) => `$${(cents / 100).toFixed(2)}`;
  const isKiosk = () => S.session?.role === 'kiosk';
  const isOwner = () => S.session?.role === 'owner';
  // Extra screens per business type (tips, deposit, artist, lookup, plate, pass, display). Off unless the server lists them.
  const has = (f) => (S.session?.features || []).includes(f);
  const passActive = (m) => m?.passUntil && new Date(m.passUntil) > new Date();
  const day = (iso) => new Date(iso).toLocaleDateString();
  const tokenName = (t) => (t === 'PI' ? 'Pi' : 'USDC');
  const toCents = (v) => { const n = Math.round(Number(v) * 100); return Number.isFinite(n) && n >= 0 && String(v).trim() !== '' ? n : null; };
  const localDay = (d = new Date()) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;

  // ---------- looks ----------
  const SKINS = { clean: 'Classic blue', aqua: 'Car wash aqua', ink: 'Tattoo ink', espresso: 'Cafe espresso', citrus: 'Bright citrus' };
  const skinStore = {
    get() { try { return localStorage.getItem('pos.skin.carwash'); } catch { return null; } },
    set(v) { try { localStorage.setItem('pos.skin.carwash', v); } catch { /* optional */ } },
  };
  const skin = () => { const v = skinStore.get() || S.session?.skin || S.config.skin; return SKINS[v] ? v : 'clean'; };
  const skinPicker = () => `<div class="skins" role="group" aria-label="Look">${Object.entries(SKINS).map(([k, label]) =>
    `<button type="button" class="swatch ${skin() === k ? 'on' : ''}" data-act="skin" data-v="${k}" aria-pressed="${skin() === k}"><i class="sw sw-${k}"></i>${esc(label)}</button>`).join('')}</div>`;

  // Simple line icons for product tiles (24x24, stroke = currentColor).
  const ICON = {
    cup: '<path d="M4 8h12v5a5 5 0 0 1-5 5H9a5 5 0 0 1-5-5z"/><path d="M16 9h2a3 3 0 0 1 0 6h-2"/><path d="M8 3v2M12 3v2"/>',
    pastry: '<path d="M3 15c2-6 16-6 18 0-3 3-15 3-18 0z"/><path d="M8 11l1 5M12 10v6M16 11l-1 5"/>',
    bottle: '<path d="M10 2h4v4l2 3v12H8V9l2-3z"/><path d="M8 13h8"/>',
    sandwich: '<path d="M3 10l9-6 9 6z"/><path d="M3 14h18M4 18h16"/>',
    cookie: '<circle cx="12" cy="12" r="9"/><circle cx="9" cy="9" r="1"/><circle cx="14" cy="13" r="1"/><circle cx="10" cy="15" r="1"/>',
    drop: '<path d="M12 3s6 7 6 11a6 6 0 0 1-12 0c0-4 6-11 6-11z"/>',
    car: '<path d="M3 16v-4l2-5h14l2 5v4z"/><circle cx="7.5" cy="16.5" r="1.8"/><circle cx="16.5" cy="16.5" r="1.8"/><path d="M5 12h14"/>',
    sparkle: '<path d="M12 3l2 6 6 2-6 2-2 6-2-6-6-2 6-2z"/><path d="M19 3v4M17 5h4"/>',
    seat: '<path d="M7 3h6l1 10H6z"/><path d="M5 13h12l1 5H4z"/><path d="M6 18v3M16 18v3"/>',
    star: '<path d="M12 3l2.7 5.6 6.1.9-4.4 4.3 1 6.1L12 17l-5.4 2.9 1-6.1L3.2 9.5l6.1-.9z"/>',
    tire: '<circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="3.5"/><path d="M12 3v5.5M12 15.5V21M3 12h5.5M15.5 12H21"/>',
    leaf: '<path d="M5 19C5 9 11 4 20 4c0 9-5 15-15 15z"/><path d="M5 19l8-8"/>',
    infinity: '<path d="M7 9a3 3 0 1 0 0 6c3 0 7-6 10-6a3 3 0 1 1 0 6c-3 0-7-6-10-6z"/>',
    ticket: '<path d="M3 7h18v3a2 2 0 0 0 0 4v3H3v-3a2 2 0 0 0 0-4z"/><path d="M14 7v10"/>',
    calendar: '<rect x="3" y="5" width="18" height="16" rx="2"/><path d="M3 10h18M8 3v4M16 3v4"/>',
    bolt: '<path d="M13 2L4 14h7l-1 8 9-12h-7z"/>',
    pen: '<path d="M4 20l4-1 11-11-3-3L5 16z"/><path d="M14 6l3 3"/>',
    clock: '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>',
    ring: '<circle cx="12" cy="14" r="6"/><path d="M9 5l3-2 3 2-3 3z"/>',
    gift: '<rect x="3" y="9" width="18" height="12" rx="1"/><path d="M3 13h18M12 9v12"/><path d="M12 9c-2-4-6-4-6-1s6 1 6 1zM12 9c2-4 6-4 6-1s-6 1-6 1z"/>',
  };
  const icon = (c) => ICON[c.icon]
    ? `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${ICON[c.icon]}</svg>`
    : `<b aria-hidden="true">${esc((c.name || '?').trim().charAt(0).toUpperCase())}</b>`;
  // Payment marks: plain glyphs, not brand logos.
  const MARK = { card: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><rect x="2" y="5" width="20" height="14" rx="2"/><path d="M2 10h20M6 15h4"/></svg>', cash: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><rect x="2" y="6" width="20" height="12" rx="2"/><circle cx="12" cy="12" r="3"/></svg>', USDC: '<b>$</b>', PI: '<b>π</b>' };

  const store = {
    get() { try { return sessionStorage.getItem('pos.token.carwash'); } catch { return null; } },
    set(v) { try { v ? sessionStorage.setItem('pos.token.carwash', v) : sessionStorage.removeItem('pos.token.carwash'); } catch { /* storage is optional */ } },
  };

  class ApiError extends Error {
    constructor(status, message) { super(message); this.status = status; }
  }

  async function request(method, path, body, token = S.token) {
    if (window.POS_MOCK) return window.POS_MOCK.call(method, path, body || {}, token);
    const headers = { 'content-type': 'application/json' };
    if (token) headers.authorization = `Bearer ${token}`;
    const res = await fetch(path, { method, headers, body: method === 'POST' ? JSON.stringify(body || {}) : undefined });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) throw new ApiError(res.status, data.error || `Request failed (${res.status})`);
    return data;
  }
  const api = { get: (p) => request('GET', p), post: (p, b) => request('POST', p, b) };

  function toast(msg) {
    toastEl.textContent = msg;
    toastEl.hidden = false;
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => (toastEl.hidden = true), 4500);
  }

  function stopTimers() {
    clearInterval(pollTimer);
    clearInterval(tickTimer);
    pollTimer = tickTimer = null;
  }

  function go(view) {
    stopTimers();
    S.view = view;
    render();
    const first = screen.querySelector('[autofocus]') || screen.querySelector('h1');
    if (first) { if (first.tagName === 'H1') first.tabIndex = -1; first.focus({ preventScroll: true }); }
    window.scrollTo(0, 0);
  }

  function signedOut(message) {
    stopTimers();
    S.token = null; S.session = null; S.order = null; S.cart = {};
    store.set(null);
    if (message) toast(message);
    go('login');
  }

  async function run(fn) {
    if (S.busy) return;
    S.busy = true;
    try {
      await fn();
    } catch (err) {
      if (err.status === 401 && S.view !== 'login' && S.view !== 'unlock' && S.view !== 'setup') signedOut('Please sign in again.');
      else toast(err.message);
    } finally {
      S.busy = false;
    }
  }

  async function startSession(data) {
    S.token = data.token || S.token;
    store.set(S.token);
    S.session = data;
    S.catalog = await api.get('/api/catalog');
    S.cart = {}; S.order = null;
    go('cart');
  }

  // ---------- header ----------
  function renderBar() {
    const name = S.session?.storeName || S.config.storeName || 'POS';
    document.title = `${name} · POS`;
    app.dataset.mode = isKiosk() ? 'kiosk' : 'counter';
    app.dataset.look = isKiosk() ? 'warm' : 'clean';
    app.dataset.skin = skin();
    const demo = S.config.demo ? '<span class="badge">Demo mode: no real money</span>' : '';
    if (!S.session) { bar.innerHTML = `<strong>${esc(name)}</strong>${demo}`; return; }
    if (isKiosk()) {
      bar.innerHTML = `<strong>${esc(name)}</strong>${demo}<span class="spacer"></span><button class="btn ghost" data-act="unlock">Staff</button>`;
      return;
    }
    const tab = (view, label) => `<button class="btn ${S.view === view ? 'here' : 'ghost'}" data-act="nav" data-view="${view}" ${S.view === view ? 'aria-current="page"' : ''}>${label}</button>`;
    bar.innerHTML = `<strong>${esc(name)}</strong>${demo}<span class="spacer"></span>
      ${tab('cart', 'Sale')}${tab('sales', 'Sales')}${tab('report', 'Report')}
      ${isOwner() ? tab('customers', 'Customers') + tab('products', 'Products') + tab('settings', 'Settings') : ''}
      <button class="btn ghost" data-act="kiosk">Start kiosk</button>
      <button class="btn ghost" data-act="lock">Lock (${esc(S.session.name)})</button>`;
  }

  // ---------- sign-in ----------
  function keypad() {
    const k = (v, label = v, aria = '') => `<button type="button" class="btn" data-act="key" data-k="${v}" ${aria ? `aria-label="${aria}"` : ''}>${label}</button>`;
    return `<div class="keypad">${[1, 2, 3, 4, 5, 6, 7, 8, 9].map((n) => k(n)).join('')}${k('back', '⌫', 'Delete last digit')}${k(0)}<button class="btn primary" style="min-height:64px;font-size:18px;padding:0">OK</button></div>`;
  }

  function viewSetup() {
    return `
      <form class="card stack narrow" data-form="setup">
        <h1>Set up this POS</h1>
        <p class="muted">Create the owner's sign-in. The owner can change prices, wallets and staff. Use a PIN only you know.</p>
        <label class="field">Business name<input name="storeName" maxlength="60" value="${esc(S.config.storeName || '')}" required autofocus autocomplete="off"></label>
        <label class="field">Your name<input name="name" maxlength="40" required autocomplete="off"></label>
        <label class="field">Owner PIN (4 to 8 digits)<input name="pin" type="password" inputmode="numeric" pattern="[0-9]{4,8}" maxlength="8" required autocomplete="new-password"></label>
        <label class="field">Repeat PIN<input name="pin2" type="password" inputmode="numeric" pattern="[0-9]{4,8}" maxlength="8" required autocomplete="new-password"></label>
        <p class="muted">Choose a look (you can change it later in Settings)</p>
        ${skinPicker()}
        <button class="btn primary block">Create owner</button>
      </form>`;
  }

  function viewLogin() {
    const unlock = S.view === 'unlock';
    return `
      <form class="card stack narrow center" data-form="${unlock ? 'unlock' : 'login'}">
        <h1>${unlock ? 'Staff PIN to leave kiosk mode' : 'Enter your PIN'}</h1>
        <input class="pin" id="pin" name="pin" type="password" inputmode="numeric" maxlength="8" autocomplete="off" aria-label="PIN" autofocus>
        ${keypad()}
        ${unlock ? '<button type="button" class="btn ghost" data-act="back-cart">← Back</button>' : ''}
      </form>`;
  }

  // ---------- cart ----------
  function cartLines() {
    return S.catalog.filter((c) => S.cart[c.sku]).map((c) => ({ ...c, qty: S.cart[c.sku] }));
  }
  function cartTotals() {
    const subtotal = cartLines().reduce((a, l) => a + l.priceCents * l.qty, 0);
    const tax = Math.round((subtotal * S.session.taxBps) / 10000);
    return { subtotal, tax, total: subtotal + tax };
  }
  const taxLabel = (name, bps) => `${esc(name)} ${(bps / 100).toFixed(bps % 100 ? 2 : 0)}%`;

  function viewCart() {
    const lines = cartLines();
    const t = cartTotals();
    const tiles = S.catalog.map((c) => `
      <button class="btn tile ${S.cart[c.sku] ? 'on' : ''}" data-act="add" data-sku="${esc(c.sku)}">
        ${c.tag ? `<em class="ribbon">${esc(c.tag)}</em>` : ''}
        <span class="ico">${icon(c)}</span>
        <span class="tname">${esc(c.name)}</span>
        <span class="tprice">${c.priceCents ? cad(c.priceCents) : 'Free with pass'}${S.cart[c.sku] ? `<small> · ${S.cart[c.sku]} in cart</small>` : ''}</span>
      </button>`).join('');
    const ups = lines.length ? (S.session.upsell || []).map((sku) => S.catalog.find((c) => c.sku === sku)).filter((c) => c && !S.cart[c.sku]).slice(0, 2) : [];
    const upsell = ups.length ? `<div class="upsell"><p><strong>${isKiosk() ? 'Make it better?' : 'Suggest to the customer'}</strong></p>${ups.map((c) => `<button class="btn up" data-act="add" data-sku="${esc(c.sku)}"><span class="ico sm">${icon(c)}</span><span>Add ${esc(c.name)}</span><b>+${cad(c.priceCents)}</b></button>`).join('')}</div>` : '';
    const tokens = S.session.tokens || [];
    const banner = `<div class="accepts"><span>We accept</span><i>${MARK.card} Card</i><i>${MARK.cash} Cash</i>${tokens.includes('USDC') ? `<i class="m-usdc">${MARK.USDC} USDC</i>` : ''}${tokens.includes('PI') ? `<i class="m-pi">${MARK.PI} Pi</i>` : ''}</div>`;
    const list = lines.length ? lines.map((l) => `
      <div class="line">
        <span class="name">${esc(l.name)}</span>
        <button class="btn qty" data-act="sub" data-sku="${esc(l.sku)}" aria-label="Remove one ${esc(l.name)}">−</button>
        <span aria-label="Quantity">${l.qty}</span>
        <button class="btn qty" data-act="add" data-sku="${esc(l.sku)}" aria-label="Add one ${esc(l.name)}">+</button>
        <span style="min-width:64px;text-align:right">${cad(l.priceCents * l.qty)}</span>
      </div>`).join('') : `<p class="muted">${isKiosk() ? 'Tap an item to start your order.' : 'Tap items to add them to the sale.'}</p>`;
    return `
      <div class="sale">
        <section class="stack">
          <h1>${isKiosk() ? 'What would you like?' : 'New sale'}</h1>
          ${banner}
          ${S.catalog.length ? `<div class="tiles">${tiles}</div>` : '<p class="muted">No products yet. The owner can add them under Products.</p>'}
        </section>
        <aside class="card stack">
          <h2>${isKiosk() ? 'Your order' : 'Cart'}</h2>
          ${customerBox()}
          <div class="lines">${list}</div>
          ${upsell}
          <div class="row between muted"><span>Subtotal</span><span>${cad(t.subtotal)}</span></div>
          <div class="row between muted"><span>${taxLabel(S.session.taxName, S.session.taxBps)}</span><span>${cad(t.tax)}</span></div>
          <div class="row between total"><span>Total</span><span>${cad(t.total)} CAD</span></div>
          <button class="btn primary block" data-act="charge" ${lines.length ? '' : 'disabled'}>${isKiosk() ? 'Pay' : 'Charge'} ${cad(t.total)}</button>
          ${lines.length ? '<button class="btn ghost block" data-act="clear">Clear</button>' : ''}
        </aside>
        ${lines.length ? `<button class="btn primary mobile-charge" data-act="charge">${lines.reduce((n, l) => n + l.qty, 0)} item${lines.reduce((n, l) => n + l.qty, 0) === 1 ? '' : 's'} · ${isKiosk() ? 'Pay' : 'Charge'} ${cad(t.total)}</button>` : ''}
      </div>`;
  }

  // ---------- returning customer (staff only) ----------
  function memberLine(m) {
    const pass = has('pass') ? (passActive(m) ? ` · <strong class="good">Pass until ${esc(day(m.passUntil))}</strong>` : ' · No active pass') : '';
    return `${esc(m.name || m.email || m.phone)}${m.plate ? ` · <span class="mono">${esc(m.plate)}</span>` : ''}<br><small class="muted">${m.points} points · ${m.visits} visit${m.visits === 1 ? "" : "s"}${pass}</small>`;
  }
  function customerBox() {
    if (!has('lookup') || isKiosk()) return '';
    if (S.customer) {
      return `<div class="member"><span>${memberLine(S.customer)}</span><button class="btn ghost" data-act="cust-clear" aria-label="Remove customer">✕</button></div>`;
    }
    const hits = S.found ? (S.found.length ? S.found.map((m, i) => `<button class="btn member pick" data-act="cust-pick" data-i="${i}"><span>${memberLine(m)}</span></button>`).join('') : '<p class="muted">No customer found. They can join after paying.</p>') : '';
    return `
      <form class="stack" data-form="cust-find" autocomplete="off">
        <div class="row nowrap"><input name="q" class="grow" placeholder="Customer: ${has('plate') ? 'plate, ' : ''}phone or email" aria-label="Find customer" value="${esc(S.findQ || '')}"><button class="btn">Find</button></div>
        ${hits}
      </form>`;
  }

  // ---------- choose payment ----------
  function viewPay() {
    const tokens = S.session.tokens || [];
    const m = [];
    if (S.session.cardEnabled) m.push(`<button class="btn method" data-act="pay-card"><i class="mark">${MARK.card}</i><span>${isKiosk() ? 'Tap or insert card' : 'Card or debit'}</span><small>On the Helcim terminal</small></button>`);
    if (!isKiosk()) m.push(`<button class="btn method" data-act="pay-cash"><i class="mark">${MARK.cash}</i><span>Cash</span><small>Change calculator</small></button>`);
    if (tokens.includes('USDC')) m.push(`<button class="btn method crypto" data-act="pay-crypto" data-token="USDC"><i class="mark m-usdc">${MARK.USDC}</i><span>USDC</span><small>Stablecoin on Solana · about 1 second</small></button>`);
    if (tokens.includes('PI')) m.push(`<button class="btn method crypto" data-act="pay-crypto" data-token="PI"><i class="mark m-pi">${MARK.PI}</i><span>Pi</span><small>Pay from Pi Wallet</small></button>`);
    return `
      <div class="stack">
        <h1>${isKiosk() ? 'How would you like to pay?' : 'Choose payment'}</h1>
        ${payExtras()}
        <p><span class="muted">Amount due</span><br><span class="big">${cad(S.order.totalCents)} CAD</span></p>
        <div class="methods">${m.join('')}</div>
        ${has('display') ? '<div class="row"><button class="btn" data-act="facing">Show customer screen</button></div>' : ''}
        <div class="row"><button class="btn ghost" data-act="back-cart">← Back to ${isKiosk() ? 'order' : 'cart'}</button></div>
      </div>`;
  }

  function payExtras() {
    const o = S.order;
    const out = [];
    if (has('tips')) {
      const base = o.subtotalCents;
      const opts = [0, 1000, 1500, 2000].map((bps) => {
        const c = Math.round((base * bps) / 10000);
        return `<button class="btn ${(o.tipCents || 0) === c ? 'on' : ''}" data-act="tip" data-v="${c}">${bps ? `${bps / 100}%<small>${cad(c)}</small>` : 'No tip'}</button>`;
      });
      out.push(`<div class="stack"><p class="muted">${isKiosk() ? 'Add a tip?' : 'Tip'}</p><div class="seg tips">${opts.join('')}</div></div>`);
    }
    if (!isKiosk() && has('artist')) {
      const list = S.session.artists || [];
      out.push(`<label class="field">Artist<select data-change="artist"><option value="">Choose artist</option>${list.map((a) => `<option ${o.artist === a ? 'selected' : ''}>${esc(a)}</option>`).join('')}</select></label>`);
    }
    if (!isKiosk() && has('deposit')) {
      out.push(`<form class="row" data-form="deposit"><label class="field grow">Deposit already paid (CAD)<input name="deposit" type="number" min="0" step="0.01" inputmode="decimal" value="${o.depositCents ? (o.depositCents / 100).toFixed(2) : ''}" placeholder="0.00"></label><button class="btn" style="align-self:flex-end">Take off bill</button></form>`);
    }
    const lines = [];
    if (o.tipCents) lines.push(`<div class="row between muted"><span>Tip</span><span>${cad(o.tipCents)}</span></div>`);
    if (o.depositCents) lines.push(`<div class="row between muted"><span>Deposit already paid</span><span>−${cad(o.depositCents)}</span></div>`);
    if (S.customer) lines.push(`<p class="muted">Points go to ${esc(S.customer.name || S.customer.email || S.customer.phone)}.</p>`);
    return out.length || lines.length ? `<div class="card stack">${out.join('')}${lines.length ? `<div class="stack">${lines.join('')}</div>` : ''}</div>` : '';
  }

  // ---------- customer-facing screen ----------
  function viewFacing() {
    const o = S.order;
    const p = o?.payment;
    let body;
    if (S.view === 'paid') body = `<p class="facing-big">Thank you!</p>${o.rewardsPoints ? `<p>${o.rewardsPoints} points added</p>` : ''}`;
    else if (S.view === 'crypto' && S.qr) body = `<img class="qr big-qr" src="${esc(S.qr)}" alt="Payment QR code"><p class="facing-big">${esc(p.amountDisplay)} ${tokenName(p.token)}</p><p>${cad(o.totalCents)} CAD · scan with your wallet</p>`;
    else if (S.view === 'card') body = `<p class="facing-big">${cad(o.totalCents)}</p><p>Tap, insert or swipe on the card terminal</p>`;
    else body = `<p class="facing-big">${cad(o.totalCents)}</p>${o.items.map((l) => `<p>${l.qty} × ${esc(l.name)}</p>`).join('')}${o.tipCents ? `<p>Tip ${cad(o.tipCents)}</p>` : ''}${o.depositCents ? `<p>Deposit −${cad(o.depositCents)}</p>` : ''}`;
    return `
      <div class="facing">
        <p class="facing-store">${esc(S.session.storeName)}</p>
        ${body}
        <button class="btn ghost facing-back" data-act="facing-off">Staff view</button>
      </div>`;
  }

  // ---------- cash ----------
  function viewCash() {
    const total = S.order.totalCents;
    const quick = [...new Set([total, Math.ceil(total / 500) * 500, Math.ceil(total / 1000) * 1000, Math.ceil(total / 2000) * 2000, 5000, 10000])].filter((v) => v >= total).slice(0, 5);
    const ok = S.tender !== null && S.tender >= total;
    return `
      <div class="card stack narrow">
        <h1>Cash</h1>
        <p><span class="muted">Amount due</span><br><span class="big">${cad(total)}</span></p>
        <p class="muted">Cash received</p>
        <div class="row">${quick.map((v) => `<button class="btn ${S.tender === v ? 'on' : ''}" data-act="tender" data-v="${v}">${v === total ? 'Exact' : cad(v)}</button>`).join('')}</div>
        <div class="row"><label for="tender-in" class="muted">Other amount $</label><input id="tender-in" type="number" min="0" step="0.01" inputmode="decimal" value="${S.tender !== null ? (S.tender / 100).toFixed(2) : ''}"></div>
        <p class="total">${S.tender === null ? '' : ok ? `Change due: ${cad(S.tender - total)}` : `Short by ${cad(total - S.tender)}`}</p>
        <button class="btn primary block" data-act="cash-done" ${ok ? '' : 'disabled'}>Complete sale</button>
        <button class="btn ghost block" data-act="back-pay">← Other payment method</button>
      </div>`;
  }

  // ---------- card ----------
  function viewCard() {
    return `
      <div class="card stack narrow center">
        <h1>${isKiosk() ? 'Tap or insert your card' : 'Waiting for card'}</h1>
        <p class="big">${cad(S.order.totalCents)}</p>
        <div class="spinner" aria-hidden="true"></div>
        <p>${isKiosk() ? 'Follow the prompts on the card terminal.' : 'Sent to the Helcim terminal. The customer can tap, insert or swipe.'}</p>
        ${S.config.demo ? '<p class="muted">Demo: approves by itself in 3 seconds.</p>' : ''}
        <div class="row" style="justify-content:center"><button class="btn ghost" data-act="cancel-pay">Cancel</button>${has('display') && !isKiosk() ? '<button class="btn" data-act="facing">Customer screen</button>' : ''}</div>
      </div>`;
  }

  // ---------- crypto ----------
  function viewCrypto() {
    const p = S.order.payment;
    const name = tokenName(p.token);
    const how = p.token === 'PI'
      ? `<ol class="steps">
           <li>Open <strong>Pi Wallet</strong> and scan the code</li>
           <li>Enter amount <span class="code">${esc(p.amountDisplay)}</span></li>
           <li>Enter memo <span class="code">${esc(p.memo)}</span></li>
           <li>Send. This screen updates by itself.</li>
         </ol>`
      : '<p>Scan with Phantom, Solflare or Coinbase Wallet. The amount is filled in for you.</p>';
    const settle = isKiosk() ? '' : `
            <div class="stack">
              <p class="muted">Settle this sale as</p>
              <div class="seg">
                <button class="btn ${p.settlement === 'keep' ? 'on' : ''}" data-act="settle" data-v="keep" aria-pressed="${p.settlement === 'keep'}">Keep as ${name}</button>
                <button class="btn ${p.settlement === 'convert' ? 'on' : ''}" data-act="settle" data-v="convert" aria-pressed="${p.settlement === 'convert'}">Convert to CAD</button>
              </div>
            </div>`;
    return `
      <div class="card stack">
        <h1>${isKiosk() ? 'Scan to pay' : `Pay with ${name}${p.token === 'PI' ? '' : ' on Solana'}`}</h1>
        <div class="qr-wrap">
          <img class="qr" src="${esc(S.qr)}" alt="Payment QR code for ${esc(p.amountDisplay)} ${name}">
          <div class="stack">
            <p><span class="big">${esc(p.amountDisplay)} ${name}</span><br>
               <span class="muted">${cad(S.order.totalCents)} CAD · 1 ${name} = $${Number(p.cadRate).toFixed(p.token === 'PI' ? 4 : 2)} CAD${p.token === 'PI' ? '' : ' · sent over the Solana network'}</span></p>
            ${how}
            <p class="muted" id="expiry"></p>
            ${settle}
            ${p.warning ? `<p class="warnbox">Payment problem: ${esc(p.warning)}. Ask the customer to send the rest with the same ${p.token === 'PI' ? 'memo' : 'code'}, or cancel.</p>` : ''}
            <p class="status row"><span class="spinner" style="width:20px;height:20px;border-width:3px" aria-hidden="true"></span> Waiting for payment…</p>
            <div class="row">
              <button class="btn ghost" data-act="cancel-pay">Cancel</button>
              <button class="btn" data-act="requote" id="requote" hidden>Get new price</button>
              ${S.config.demo ? '<button class="btn" data-act="simulate">Demo: customer pays now</button>' : ''}
              ${has('display') && !isKiosk() ? '<button class="btn" data-act="facing">Customer screen</button>' : ''}
            </div>
          </div>
        </div>
      </div>`;
  }

  function tickExpiry() {
    const el = document.getElementById('expiry');
    if (!el || !S.order?.payment?.expiresAt) return;
    const left = Math.floor((new Date(S.order.payment.expiresAt) - Date.now()) / 1000);
    if (left > 0) {
      el.textContent = `Price held for ${Math.floor(left / 60)}:${String(left % 60).padStart(2, '0')}`;
    } else {
      el.textContent = 'Price hold ended. If the customer has not sent yet, get a new price.';
      const btn = document.getElementById('requote');
      if (btn) btn.hidden = false;
    }
  }

  // ---------- paid + receipt ----------
  function describePayment(o) {
    const p = o.payment;
    if (p.method === 'cash') return `Cash ${cad(p.tenderedCents)} · change ${cad(p.changeCents)}`;
    if (p.method === 'card') return `${esc(p.cardType || 'Card')} ending ${esc(p.last4 || '----')}`;
    return `${esc(p.amountDisplay)} ${tokenName(p.token)}`;
  }
  function describeSettlement(o) {
    const s = o.settlement || {};
    const name = tokenName(o.payment.token);
    if (s.type === 'cash') return 'In the cash drawer';
    if (s.type === 'helcim') return 'Deposited to your bank by Helcim';
    if (s.type === 'keep') return `Kept as ${name} in your wallet`;
    if (s.status === 'needs_attention') return `Convert to CAD by hand (about ${cad(s.estCadCents || 0)})`;
    return `Converting to CAD (about ${cad(s.estCadCents || 0)}) via ${esc(s.provider || 'partner')}`;
  }

  function receipt(o) {
    const p = o.payment;
    const ref = p.method === 'crypto' && p.signature ? `<div class="r"><span>Transaction</span><span class="mono">${esc(String(p.signature).slice(0, 20))}…</span></div>` : '';
    return `
      <div class="receipt" id="receipt">
        <div class="r strong"><span>${esc(S.session.storeName)}</span><span>#${o.number}</span></div>
        <div class="r muted"><span>${esc(new Date(o.paidAt || o.createdAt).toLocaleString())}</span><span>${esc(o.soldBy || '')}</span></div>
        ${o.items.map((l) => `<div class="r"><span>${l.qty} × ${esc(l.name)}</span><span>${cad(l.priceCents * l.qty)}</span></div>`).join('')}
        <div class="r muted"><span>Subtotal</span><span>${cad(o.subtotalCents)}</span></div>
        <div class="r muted"><span>${taxLabel(o.taxName || 'Tax', o.taxBps ?? 0)}</span><span>${cad(o.taxCents)}</span></div>
        ${o.tipCents ? `<div class="r muted"><span>Tip</span><span>${cad(o.tipCents)}</span></div>` : ''}
        ${o.depositCents ? `<div class="r muted"><span>Deposit already paid</span><span>−${cad(o.depositCents)}</span></div>` : ''}
        <div class="r strong"><span>Total</span><span>${cad(o.totalCents)} CAD</span></div>
        ${o.artist ? `<div class="r"><span>Artist</span><span>${esc(o.artist)}</span></div>` : ''}
        <div class="r"><span>Paid by</span><span>${describePayment(o)}</span></div>
        ${ref}
      </div>`;
  }

  function viewPaid() {
    const o = S.order;
    return `
      <div class="card stack narrow center">
        <svg class="tick no-print" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="10"/><path d="M7 12.5l3 3 7-7"/></svg>
        <h1 class="no-print">${isKiosk() ? 'Thank you!' : `Paid ${cad(o.totalCents)}`}</h1>
        ${receipt(o)}
        ${isKiosk() ? '' : `<p class="muted no-print">${describeSettlement(o)}</p>`}
        ${rewardsBox()}
        <div class="row no-print" style="justify-content:center">
          ${window.POS_MOCK ? '' : '<button class="btn" data-act="print">Print receipt</button>'}
          <button class="btn" disabled title="Not connected in this prototype">Email (soon)</button>
          <button class="btn" disabled title="Not connected in this prototype">Text (soon)</button>
        </div>
        <button class="btn primary block no-print" data-act="new-sale">${isKiosk() ? 'Done' : 'New sale'}</button>
        ${isKiosk() ? '<p class="muted no-print" id="reset-note"></p>' : ''}
      </div>`;
  }

  // ---------- rewards signup (after payment, never blocks the sale) ----------
  function rewardsBox() {
    if (S.order.rewardsMemberId && S.customer) {
      const m = S.customer;
      return `<div class="card stack no-print rewards" role="status"><h2>${S.order.rewardsPoints ? `${S.order.rewardsPoints} points added` : 'Visit added'}</h2>
        <p>for ${esc(m.name || m.email || m.phone)}.${S.order.items.some((l) => l.sku === 'unlimited') ? ' Unlimited pass extended by a month.' : ''}</p></div>`;
    }
    const d = S.rewardsDone;
    if (d) {
      return `<div class="card stack no-print rewards" role="status"><h2>You're in the rewards program</h2>
        <p>${d.pointsAdded ? `${d.pointsAdded} points added for this visit.` : 'Welcome!'}${d.marketing ? ' Watch your inbox for offers.' : ''}</p></div>`;
    }
    return `
      <form class="card stack no-print rewards" data-form="rewards" autocomplete="off">
        <h2>Join our rewards</h2>
        <p class="muted">Earn 1 point per dollar. Enter an email or a phone number.</p>
        <div class="grid2">
          <label class="field">Name (optional)<input name="name" maxlength="60" autocomplete="off"></label>
          <label class="field">Email<input name="email" type="email" maxlength="254" inputmode="email" autocomplete="off"></label>
          <label class="field">Phone<input name="phone" type="tel" maxlength="20" inputmode="tel" autocomplete="off"></label>
          ${has('plate') ? '<label class="field">Licence plate (optional)<input name="plate" maxlength="10" autocomplete="off" style="text-transform:uppercase"></label>' : ''}
        </div>
        <label class="check"><input type="checkbox" name="marketing"> <span>${esc(S.session.consentText || '')}</span></label>
        <div class="row"><button class="btn">Join rewards</button></div>
      </form>`;
  }

  // ---------- owner: rewards members ----------
  const SYNC_LABEL = { synced: 'Sent to Sellbird', pending: 'Sending…', retrying: 'Will retry', failed: 'Failed', not_opted_in: 'No marketing', not_configured: 'Sellbird not set up' };
  function viewCustomers() {
    const r = S.rewards;
    const rows = r.list.map((m) => `
      <tr><td>${esc(m.name || '—')}</td><td>${esc(m.email)}<br>${esc(m.phone)}${m.plate ? `<br><span class="mono">${esc(m.plate)}</span>` : ''}</td><td>${m.points}</td><td>${m.visits}${has('pass') ? `<br><small class="muted">${passActive(m) ? `Pass until ${esc(day(m.passUntil))}` : 'No pass'}</small>` : ''}</td>
      <td>${m.marketing ? 'Yes' : 'No'}${m.marketing && m.consent ? `<br><small class="muted">${esc(new Date(m.consent.at).toLocaleDateString())}</small>` : ''}</td>
      <td>${esc(SYNC_LABEL[m.sync.status] || m.sync.status)}${m.sync.lastError && m.sync.status !== 'synced' ? `<br><small class="muted">${esc(m.sync.lastError)}</small>` : ''}</td>
      <td style="white-space:nowrap">
        ${m.sync.status === 'failed' ? `<button class="btn ghost" data-act="rewards-retry" data-id="${esc(m.id)}">Retry</button>` : ''}
        ${m.marketing ? `<button class="btn ghost" data-act="rewards-optout" data-id="${esc(m.id)}">Stop marketing</button>` : ''}
      </td></tr>`).join('');
    return `
      <div class="stack">
        <h1>Rewards customers</h1>
        <div class="stats">
          <div class="stat"><span class="muted">Members</span><b>${r.members}</b></div>
          <div class="stat"><span class="muted">Said yes to marketing</span><b>${r.optedIn}</b></div>
          <div class="stat"><span class="muted">In Sellbird</span><b>${r.synced}</b></div>
          <div class="stat"><span class="muted">Waiting / failed</span><b>${r.waiting} / ${r.failed}</b></div>
        </div>
        ${r.sellbirdConnected || S.config.demo ? '' : '<p class="warnbox">Sellbird is not connected yet, so signups stay in the POS. Its key is set on the server, not here.</p>'}
        ${S.config.demo && !r.sellbirdConnected ? '<p class="muted">Demo mode: nothing is really sent to Sellbird.</p>' : ''}
        <div class="card scroll-x">${rows ? `<table><thead><tr><th>Name</th><th>Contact</th><th>Points</th><th>Visits</th><th>Marketing</th><th>Sellbird</th><th></th></tr></thead><tbody>${rows}</tbody></table>` : '<p class="muted">No members yet. Customers join on the receipt screen after paying.</p>'}</div>
      </div>`;
  }

  // ---------- sales + report ----------
  function viewSales() {
    const rows = S.sales.map((o) => `
      <tr><td>#${o.number}</td><td>${esc(new Date(o.createdAt).toLocaleString())}</td><td>${cad(o.totalCents)}</td>
      <td>${o.payment ? esc(o.payment.method === 'crypto' ? tokenName(o.payment.token) : o.payment.method) : ''}</td>
      <td>${esc(o.status.replace('_', ' '))}</td><td>${o.status === 'paid' ? describeSettlement(o) : ''}${(o.alerts || []).map((a) => `<br><strong>Check:</strong> ${esc(a.message)}`).join('')}</td></tr>`).join('');
    return `
      <div class="card stack">
        <h1>Sales</h1>
        ${rows ? `<div class="scroll-x"><table><thead><tr><th>Sale</th><th>Time</th><th>Total</th><th>Method</th><th>Status</th><th>Where the money is</th></tr></thead><tbody>${rows}</tbody></table></div>` : '<p class="muted">No sales yet.</p>'}
      </div>`;
  }

  function viewReport() {
    const r = S.report;
    const label = { cash: 'Cash', card: 'Card and debit', USDC: 'USDC', PI: 'Pi' };
    const got = (k, m) => (k === 'USDC' ? `${(m.received / 1e6).toFixed(2)} USDC` : k === 'PI' ? `${(m.received / 1e7).toFixed(2)} Pi` : '');
    const rows = ['cash', 'card', 'USDC', 'PI'].filter((k) => r.methods[k]).map((k) => `<tr><td>${label[k]}</td><td>${r.methods[k].count}</td><td>${cad(r.methods[k].cents)}</td><td>${got(k, r.methods[k])}</td></tr>`).join('');
    const conv = r.toConvert.map((c) => `<tr><td>#${c.number}</td><td>${esc(c.amountDisplay)} ${tokenName(c.token)}</td><td>about ${cad(c.estCadCents)}</td><td>${c.status === 'needs_attention' ? 'Convert by hand' : esc(c.status)}</td></tr>`).join('');
    return `
      <div class="stack">
        <div class="row between"><h1>Daily report</h1>
          <label class="row muted" for="report-day">Day <input id="report-day" type="date" value="${esc(S.reportDay)}" max="${localDay()}" style="height:44px;border-radius:8px;border:1px solid var(--line);background:var(--surface);color:var(--ink);font:inherit;padding:0 8px"></label></div>
        <div class="stats">
          <div class="stat"><span class="muted">Total sales</span><b>${cad(r.totalCents)}</b></div>
          <div class="stat"><span class="muted">Number of sales</span><b>${r.count}</b></div>
          <div class="stat"><span class="muted">Tax collected</span><b>${cad(r.taxCents)}</b></div>
        </div>
        <div class="card stack"><h2>By payment method</h2>
          ${rows ? `<div class="scroll-x"><table><thead><tr><th>Method</th><th>Sales</th><th>Total (CAD)</th><th>Coins received</th></tr></thead><tbody>${rows}</tbody></table></div>` : '<p class="muted">No paid sales on this day.</p>'}
        </div>
        ${r.tipCents || r.depositCents ? `<div class="stats">${r.tipCents ? `<div class="stat"><span class="muted">Tips</span><b>${cad(r.tipCents)}</b></div>` : ''}${r.depositCents ? `<div class="stat"><span class="muted">Deposits taken off bills</span><b>${cad(r.depositCents)}</b></div>` : ''}</div>` : ''}
        ${r.byArtist && Object.keys(r.byArtist).length ? `<div class="card stack"><h2>By artist</h2><div class="scroll-x"><table><thead><tr><th>Artist</th><th>Sales</th><th>Work (before tax)</th><th>Tips</th></tr></thead><tbody>${Object.entries(r.byArtist).map(([a, v]) => `<tr><td>${esc(a)}</td><td>${v.count}</td><td>${cad(v.cents)}</td><td>${cad(v.tipCents)}</td></tr>`).join('')}</tbody></table></div></div>` : ''}
        ${conv ? `<div class="card stack"><h2>Crypto to convert to CAD</h2><div class="scroll-x"><table><thead><tr><th>Sale</th><th>Amount</th><th>CAD value at sale</th><th>Status</th></tr></thead><tbody>${conv}</tbody></table></div></div>` : ''}
        ${r.alerts.length ? `<div class="card stack"><h2>Needs your attention</h2>${r.alerts.map((a) => `<p class="warnbox">Sale #${a.number}: ${esc(a.message)}</p>`).join('')}</div>` : ''}
      </div>`;
  }

  // ---------- owner: products ----------
  function viewProducts() {
    const rows = S.products.map((p) => `
      <tr class="${p.active ? '' : 'off'}">
        <td><input form="p-${esc(p.sku)}" name="name" value="${esc(p.name)}" maxlength="60" required aria-label="Name of ${esc(p.name)}"></td>
        <td style="width:140px"><input form="p-${esc(p.sku)}" name="price" type="number" min="0" step="0.01" inputmode="decimal" value="${(p.priceCents / 100).toFixed(2)}" required aria-label="Price of ${esc(p.name)}"></td>
        <td style="white-space:nowrap">
          <form id="p-${esc(p.sku)}" data-form="product-save" data-sku="${esc(p.sku)}" style="display:inline"><button class="btn">Save</button></form>
          <button class="btn ghost" data-act="product-toggle" data-sku="${esc(p.sku)}">${p.active ? 'Stop selling' : 'Sell again'}</button>
        </td>
      </tr>`).join('');
    return `
      <div class="stack">
        <h1>Products</h1>
        <div class="card scroll-x"><table><thead><tr><th>Name</th><th>Price (CAD)</th><th></th></tr></thead><tbody>${rows}</tbody></table></div>
        <form class="card stack" data-form="product-add">
          <h2>Add a product</h2>
          <div class="grid2">
            <label class="field">Name<input name="name" maxlength="60" required></label>
            <label class="field">Price (CAD)<input name="price" type="number" min="0" step="0.01" inputmode="decimal" required></label>
          </div>
          <div class="row"><button class="btn primary">Add product</button></div>
        </form>
      </div>`;
  }

  // ---------- owner: settings ----------
  function viewSettings() {
    const s = S.settings;
    const staff = s.staff.map((m) => `<tr><td>${esc(m.name)}</td><td>${m.role === 'owner' ? 'Owner' : 'Cashier'}</td><td style="text-align:right"><button class="btn ghost" data-act="staff-remove" data-id="${esc(m.id)}" data-name="${esc(m.name)}">Remove</button></td></tr>`).join('');
    return `
      <div class="stack">
        <h1>Settings</h1>
        <div class="card stack">
          <h2>Look</h2>
          <p class="muted">Colours of this screen. Saved on this device.</p>
          ${skinPicker()}
        </div>
        <form class="card stack" data-form="settings">
          <h2>Store</h2>
          <div class="grid2">
            <label class="field">Store name<input name="storeName" value="${esc(s.storeName)}" maxlength="60" required></label>
            <label class="field">Tax name<input name="taxName" value="${esc(s.taxName)}" maxlength="12" required></label>
            <label class="field">Tax rate (%)<input name="taxPct" type="number" min="0" max="30" step="0.01" value="${(s.taxBps / 100).toFixed(2)}" required></label>
            <label class="field">Crypto sales settle as
              <select name="settlementDefault"><option value="convert" ${s.settlementDefault === 'convert' ? 'selected' : ''}>Convert to CAD</option><option value="keep" ${s.settlementDefault === 'keep' ? 'selected' : ''}>Keep the coin</option></select></label>
          </div>
          <h2>Where crypto is paid</h2>
          <p class="muted">Customers pay these addresses directly. Check each one twice: a wrong address sends money to someone else. Leave one empty to stop accepting that coin.</p>
          <label class="field">Solana wallet address (for USDC)<input name="merchantWallet" class="mono" value="${esc(s.merchantWallet)}" maxlength="64" autocomplete="off" spellcheck="false"></label>
          <label class="field">Pi wallet address<input name="piWallet" class="mono" value="${esc(s.piWallet)}" maxlength="64" autocomplete="off" spellcheck="false"></label>
          <p class="muted">Card payments: ${s.demo ? 'simulated in demo mode.' : s.helcimConnected ? 'Helcim is connected.' : 'Helcim is not connected yet. Its keys are set on the server, not here.'}</p>
          <div class="row"><button class="btn primary">Save settings</button></div>
        </form>
        <div class="card stack">
          <h2>Staff</h2>
          <div class="scroll-x"><table><thead><tr><th>Name</th><th>Role</th><th></th></tr></thead><tbody>${staff}</tbody></table></div>
          <form class="stack" data-form="staff-add">
            <div class="grid2">
              <label class="field">Name<input name="name" maxlength="40" required autocomplete="off"></label>
              <label class="field">Role<select name="role"><option value="cashier">Cashier (sales only)</option><option value="owner">Owner (everything)</option></select></label>
              <label class="field">PIN (4 to 8 digits)<input name="pin" type="password" inputmode="numeric" pattern="[0-9]{4,8}" maxlength="8" required autocomplete="new-password"></label>
            </div>
            <div class="row"><button class="btn">Add staff member</button></div>
          </form>
        </div>
      </div>`;
  }

  const VIEWS = {
    loading: () => '<p class="muted">Loading…</p>',
    setup: viewSetup, login: viewLogin, unlock: viewLogin, cart: viewCart, pay: viewPay, cash: viewCash, card: viewCard,
    crypto: viewCrypto, paid: viewPaid, sales: viewSales, report: viewReport, products: viewProducts, settings: viewSettings, customers: viewCustomers,
  };

  function render() {
    renderBar();
    const facing = S.facing && S.order && ['pay', 'card', 'crypto', 'paid'].includes(S.view);
    app.dataset.facing = facing ? 'on' : '';
    screen.innerHTML = facing ? viewFacing() : VIEWS[S.view]();
    if (S.view === 'crypto') tickExpiry();
  }

  // ---------- flows ----------
  function startPolling() {
    stopTimers();
    if (S.view === 'crypto') tickTimer = setInterval(tickExpiry, 1000);
    pollTimer = setInterval(async () => {
      try {
        const o = await api.get(`/api/orders/${S.order.id}`);
        const key = (x) => JSON.stringify([x.status, x.payment?.warning, x.payment?.status]);
        const before = key(S.order);
        S.order = o;
        if (o.status === 'paid') return showPaid();
        if (o.status === 'open') {
          const why = o.payment?.status === 'declined' ? 'Card declined.' : o.payment?.status === 'cancelled_on_terminal' ? 'Cancelled on the terminal.' : 'Payment stopped.';
          toast(`${why} Choose a payment method.`);
          return go('pay');
        }
        if (before !== key(o)) render();
      } catch (err) {
        if (err.status === 401) signedOut('Please sign in again.');
      }
    }, 1500);
  }

  function showPaid() {
    S.rewardsDone = null;
    go('paid');
    kioskReset(KIOSK_RESET_SEC);
  }

  // Kiosk starts over by itself. The countdown pauses while a customer fills in the rewards form.
  function kioskReset(sec) {
    if (!isKiosk()) return;
    clearInterval(tickTimer);
    let left = sec;
    const note = () => { const el = document.getElementById('reset-note'); if (el) el.textContent = `Starting over in ${left} seconds`; };
    note();
    tickTimer = setInterval(() => { left -= 1; note(); if (left <= 0) newSale(); }, 1000);
  }

  function newSale() {
    S.cart = {}; S.order = null; S.qr = null; S.tender = null; S.rewardsDone = null; S.customer = null; S.found = null; S.findQ = ''; S.facing = false;
    go('cart');
  }

  async function loadReport() {
    const [y, m, d] = S.reportDay.split('-').map(Number);
    const from = new Date(y, m - 1, d);
    const to = new Date(y, m - 1, d + 1);
    S.report = await api.get(`/api/report?from=${encodeURIComponent(from.toISOString())}&to=${encodeURIComponent(to.toISOString())}`);
  }

  const NAV = {
    cart: async () => { S.catalog = await api.get('/api/catalog'); },
    sales: async () => { S.sales = await api.get('/api/orders'); },
    report: async () => { S.reportDay = S.reportDay || localDay(); await loadReport(); },
    products: async () => { S.products = await api.get('/api/products'); },
    settings: async () => { S.settings = await api.get('/api/settings'); },
    customers: async () => { S.rewards = await api.get('/api/rewards'); },
  };

  const ACTIONS = {
    key: (el) => {
      const pin = document.getElementById('pin');
      pin.value = el.dataset.k === 'back' ? pin.value.slice(0, -1) : (pin.value + el.dataset.k).slice(0, 8);
    },
    nav: (el) => run(async () => { await NAV[el.dataset.view](); go(el.dataset.view); }),
    lock: () => run(async () => { await api.post('/api/logout').catch(() => {}); signedOut(); }),
    kiosk: () => run(async () => { await startSession(await api.post('/api/kiosk/start')); toast('Kiosk mode is on. Tap Staff and enter a PIN to leave.'); }),
    unlock: () => go('unlock'),
    add: (el) => { S.cart[el.dataset.sku] = Math.min((S.cart[el.dataset.sku] || 0) + 1, 99); render(); },
    sub: (el) => { const n = (S.cart[el.dataset.sku] || 0) - 1; if (n > 0) S.cart[el.dataset.sku] = n; else delete S.cart[el.dataset.sku]; render(); },
    clear: () => { S.cart = {}; render(); },
    charge: () => run(async () => {
      S.order = await api.post('/api/orders', { items: cartLines().map((l) => ({ sku: l.sku, qty: l.qty })) });
      if (S.customer) S.order = await api.post(`/api/orders/${S.order.id}/adjust`, { customerId: S.customer.id });
      go('pay');
    }),
    'back-cart': () => go('cart'),
    'back-pay': () => go('pay'),
    'pay-cash': () => { S.tender = null; go('cash'); },
    tender: (el) => { S.tender = Number(el.dataset.v); render(); },
    'cash-done': () => run(async () => { S.order = await api.post(`/api/orders/${S.order.id}/pay/cash`, { tenderedCents: S.tender }); showPaid(); }),
    'pay-card': () => run(async () => { S.order = await api.post(`/api/orders/${S.order.id}/pay/card`); go('card'); startPolling(); }),
    'pay-crypto': (el) => run(async () => {
      const r = await api.post(`/api/orders/${S.order.id}/pay/crypto`, { token: el.dataset.token });
      S.qr = r.qr; S.order = r;
      go('crypto'); startPolling();
    }),
    requote: () => run(async () => {
      const r = await api.post(`/api/orders/${S.order.id}/pay/crypto`, { token: S.order.payment.token, settlement: S.order.payment.settlement });
      S.qr = r.qr; S.order = r;
      render();
    }),
    settle: (el) => run(async () => { S.order = await api.post(`/api/orders/${S.order.id}/settlement`, { settlement: el.dataset.v }); render(); }),
    simulate: () => run(async () => { S.order = await api.post(`/api/orders/${S.order.id}/simulate-crypto`); showPaid(); }),
    'cancel-pay': () => run(async () => { S.order = await api.post(`/api/orders/${S.order.id}/cancel-payment`); go('pay'); }),
    print: () => window.print(),
    'new-sale': newSale,
    'product-toggle': (el) => run(async () => {
      const p = S.products.find((x) => x.sku === el.dataset.sku);
      await api.post(`/api/products/${p.sku}`, { active: !p.active });
      await NAV.products(); render();
    }),
    'cust-pick': (el) => { S.customer = S.found[Number(el.dataset.i)]; S.found = null; render(); },
    'cust-clear': () => { S.customer = null; S.found = null; S.findQ = ''; render(); },
    tip: (el) => run(async () => { S.order = await api.post(`/api/orders/${S.order.id}/adjust`, { tipCents: Number(el.dataset.v) }); render(); }),
    facing: () => { S.facing = true; render(); },
    skin: (el) => {
      skinStore.set(el.dataset.v);
      if (S.view !== 'setup') return render();
      app.dataset.skin = skin(); // keep what was typed in the setup form
      screen.querySelectorAll('.swatch').forEach((x) => { x.classList.toggle('on', x.dataset.v === el.dataset.v); x.setAttribute('aria-pressed', x.dataset.v === el.dataset.v); });
    },
    'facing-off': () => { S.facing = false; render(); },
    'rewards-optout': (el) => run(async () => {
      await api.post(`/api/rewards/${el.dataset.id}/opt-out`);
      await NAV.customers(); render();
      toast('Marketing stopped for this customer. Sellbird is told too.');
    }),
    'rewards-retry': (el) => run(async () => {
      await api.post(`/api/rewards/${el.dataset.id}/retry`);
      await NAV.customers(); render();
    }),
    'staff-remove': (el) => run(async () => {
      await api.post(`/api/staff/${el.dataset.id}/remove`);
      await NAV.settings(); render();
      toast(`${el.dataset.name} was removed and signed out.`);
    }),
  };

  const clearPin = () => { const pin = document.getElementById('pin'); if (pin) pin.value = ''; };

  const FORMS = {
    setup: (f) => run(async () => {
      if (f.get('pin') !== f.get('pin2')) throw new Error('The two PINs do not match.');
      await startSession(await request('POST', '/api/setup', { storeName: f.get('storeName').trim(), name: f.get('name'), pin: f.get('pin') }, null));
    }),
    login: (f) => run(async () => {
      const data = await request('POST', '/api/login', { pin: f.get('pin') }, null).catch((err) => { clearPin(); throw err; });
      await startSession(data);
    }),
    unlock: (f) => run(async () => {
      const kioskToken = S.token;
      const data = await request('POST', '/api/login', { pin: f.get('pin') }, null).catch((err) => { clearPin(); throw err; });
      await request('POST', '/api/logout', {}, kioskToken).catch(() => {});
      await startSession(data);
    }),
    'product-add': (f) => run(async () => {
      const priceCents = toCents(f.get('price'));
      if (priceCents === null) throw new Error('Enter a price, for example 4.50');
      await api.post('/api/products', { name: f.get('name'), priceCents });
      await NAV.products(); render();
      toast('Product added.');
    }),
    'product-save': (f, form) => run(async () => {
      const priceCents = toCents(f.get('price'));
      if (priceCents === null) throw new Error('Enter a price, for example 4.50');
      await api.post(`/api/products/${form.dataset.sku}`, { name: f.get('name'), priceCents });
      await NAV.products(); render();
      toast('Saved.');
    }),
    settings: (f) => run(async () => {
      const pct = Number(f.get('taxPct'));
      if (!Number.isFinite(pct)) throw new Error('Enter the tax rate as a number, for example 13');
      await api.post('/api/settings', {
        storeName: f.get('storeName'), taxName: f.get('taxName'), taxBps: Math.round(pct * 100), settlementDefault: f.get('settlementDefault'),
        merchantWallet: f.get('merchantWallet').trim(), piWallet: f.get('piWallet').trim(),
      });
      S.session = { ...(await api.get('/api/session')), token: S.token };
      S.config.storeName = S.session.storeName;
      await NAV.settings(); render();
      toast('Settings saved.');
    }),
    'cust-find': (f) => run(async () => {
      S.findQ = f.get('q').trim();
      S.found = await api.get(`/api/customers/find?q=${encodeURIComponent(S.findQ)}`);
      render();
    }),
    deposit: (f) => run(async () => {
      const c = toCents(f.get('deposit') || '0');
      if (c === null) throw new Error('Enter the deposit, for example 100');
      S.order = await api.post(`/api/orders/${S.order.id}/adjust`, { depositCents: c });
      render();
    }),
    rewards: (f) => run(async () => {
      const email = f.get('email').trim();
      const phone = f.get('phone').trim();
      if (!email && !phone) throw new Error('Enter an email or a phone number.');
      S.rewardsDone = await api.post('/api/rewards/join', {
        orderId: S.order.id, name: f.get('name').trim(), email, phone, plate: (f.get('plate') || '').trim() || undefined, marketingOptIn: f.get('marketing') === 'on',
      });
      render();
      kioskReset(KIOSK_RESET_SEC);
    }),
    'staff-add': (f) => run(async () => {
      await api.post('/api/staff', { name: f.get('name'), role: f.get('role'), pin: f.get('pin') });
      await NAV.settings(); render();
      toast('Staff member added.');
    }),
  };

  document.addEventListener('click', (e) => {
    const el = e.target.closest('[data-act]');
    if (el && !el.disabled && ACTIONS[el.dataset.act]) ACTIONS[el.dataset.act](el);
  });
  document.addEventListener('submit', (e) => {
    const form = e.target.closest('[data-form]');
    if (!form) return;
    e.preventDefault();
    FORMS[form.dataset.form](new FormData(form), form);
  });
  // While a customer types in the rewards form the kiosk waits longer, then still starts over.
  const rewardsTyping = (e) => { if (isKiosk() && S.view === 'paid' && e.target.closest('[data-form="rewards"]')) kioskReset(KIOSK_FORM_SEC); };
  screen.addEventListener('focusin', rewardsTyping);
  screen.addEventListener('input', rewardsTyping);
  screen.addEventListener('change', (e) => {
    if (e.target.dataset.change === 'artist') {
      run(async () => { S.order = await api.post(`/api/orders/${S.order.id}/adjust`, { artist: e.target.value }); render(); });
    } else if (e.target.id === 'tender-in') {
      const v = toCents(e.target.value);
      S.tender = v && v > 0 ? v : null;
      render();
    } else if (e.target.id === 'report-day' && e.target.value) {
      S.reportDay = e.target.value;
      run(async () => { await loadReport(); render(); });
    }
  });

  (async function init() {
    try {
      S.config = await request('GET', '/api/config', null, null);
      if (S.config.needsSetup) return go('setup');
      S.token = store.get();
      if (!S.token) return go('login');
      try {
        await startSession(await api.get('/api/session'));
      } catch (err) {
        if (err.status === 401) return signedOut();
        throw err;
      }
    } catch (err) {
      renderBar();
      screen.innerHTML = `<div class="card"><h1>Cannot reach the POS server</h1><p class="muted">${esc(err.message)}</p></div>`;
    }
  })();
})();
