/* Stand-alone demo backend: the same API as src/app.js in demo mode, running in the browser.
   Nothing here touches a real network, wallet or terminal, and everything is forgotten on reload. */
window.POS_MOCK = (function () {
  'use strict';
  const RANK = { public: 0, kiosk: 1, cashier: 2, owner: 3 };
  const USDC_MINT = '4zMMC9srt5Ri5X14GAgXhaHii3GnPAEERYPJgZJDncDU';
  const CAD_PER_USD = 1.37;
  const CAD_PER_PI = 0.3; // placeholder, not a real price
  const PRESET = {"features":["tips","lookup","plate","pass","display"],"artists":[],"skin":"aqua","upsell":["tires","fresh","unlimited"]}; // business type: which extra screens this demo shows
  const DAY = 24 * 60 * 60 * 1000;
  const db = {
    products: [{"sku":"passwash","name":"Pass wash (members)","priceCents":0,"icon":"ticket"},{"sku":"basic","name":"Basic exterior wash","priceCents":1200,"icon":"drop"},{"sku":"deluxe","name":"Deluxe wash + underbody","priceCents":1800,"icon":"car","tag":"Popular"},{"sku":"ultimate","name":"Ultimate wash + wax","priceCents":2500,"icon":"sparkle"},{"sku":"interior","name":"Interior vacuum + wipe","priceCents":3500,"icon":"seat"},{"sku":"detail","name":"Full detail","priceCents":14900,"icon":"star"},{"sku":"tires","name":"Tire shine add-on","priceCents":500,"icon":"tire"},{"sku":"fresh","name":"Air freshener","priceCents":300,"icon":"leaf"},{"sku":"unlimited","name":"Unlimited wash pass (1 month)","priceCents":3999,"icon":"infinity","tag":"Best value"}].map((c) => ({ ...c, active: true })),
    staff: [],
    sessions: new Map(),
    orders: new Map(),
    members: [],
    nextNumber: 1001,
    settings: { storeName: "Sparkle Car Wash", taxName: 'HST', taxBps: 1300, settlementDefault: 'convert', merchantWallet: 'DemoWa11etDoNotSendFunds11111111111111111111', piWallet: 'G' + 'DEMO'.repeat(13) + 'AAA' },
  };
  const now = () => new Date().toISOString();
  const id = () => crypto.randomUUID();
  const rand = (n, abc) => Array.from(crypto.getRandomValues(new Uint8Array(n)), (b) => abc[b % abc.length]).join('');
  const copy = (o) => JSON.parse(JSON.stringify(o));
  const fail = (status, msg) => { const e = new Error(msg); e.status = status; throw e; };
  const need = (oid) => db.orders.get(oid) || fail(404, 'order not found');
  const payable = (o) => {
    if (o.status === 'paid') fail(409, 'order already paid');
    if (o.status === 'awaiting_payment' && o.payment.method === 'card') fail(409, 'the card terminal has this sale; wait or cancel it first');
    if (o.items.some((l) => l.sku === 'passwash')) {
      const m = db.members.find((x) => x.id === o.customerId);
      if (!m || !(m.passUntil > now())) fail(400, 'Pass wash needs a customer with an active unlimited pass. Find the customer first.');
    }
  };
  // Points (and a car wash pass) go to the customer the cashier picked before payment.
  function afterPaid(o) {
    const m = db.members.find((x) => x.id === o.customerId);
    if (!m || o.rewardsMemberId) return;
    o.rewardsPoints = Math.floor(o.totalCents / 100);
    m.points += o.rewardsPoints; m.visits += 1; o.rewardsMemberId = m.id;
    extendPass(m, o);
  }
  function extendPass(m, o) {
    const months = o.items.filter((l) => l.sku === 'unlimited').reduce((a, l) => a + l.qty, 0);
    if (!months) return;
    const from = m.passUntil > now() ? new Date(m.passUntil).getTime() : Date.now();
    m.passUntil = new Date(from + months * 30 * DAY).toISOString();
  }
  function recalc(o) {
    const due = o.subtotalCents + o.taxCents;
    o.depositCents = Math.min(o.depositCents || 0, due);
    o.totalCents = due + (o.tipCents || 0) - o.depositCents;
  }
  const pinOk = (pin) => /^\d{4,8}$/.test(pin || '');
  const cents = (v) => Number.isInteger(v) && v >= 0 && v <= 10000000;

  function info(session) {
    const s = db.settings;
    return { role: session.role, name: session.name, demo: true, storeName: s.storeName, taxName: s.taxName, taxBps: s.taxBps, settlementDefault: s.settlementDefault,
      tokens: [s.merchantWallet && 'USDC', s.piWallet && 'PI'].filter(Boolean), cardEnabled: true, features: PRESET.features, artists: PRESET.artists || [], skin: PRESET.skin, upsell: PRESET.upsell,
      consentText: `Yes, ${s.storeName} may send me rewards and offers by email or text. I can unsubscribe at any time.` };
  }
  function open(session) {
    const token = id();
    db.sessions.set(token, session);
    return { token, ...info(session) };
  }
  function estCad(p) {
    return p.token === 'PI' ? Math.floor((p.received / 1e7) * p.cadRate * 100) : Math.floor((p.received / 1e4) * p.cadRate);
  }

  const routes = {
    'GET /api/config': ['public', () => ({ demo: true, storeName: db.settings.storeName, needsSetup: db.staff.length === 0, skin: PRESET.skin })],
    'POST /api/setup': ['public', ({ body }) => {
      if (db.staff.length) fail(409, 'already set up');
      if (!pinOk(body.pin)) fail(400, 'PIN must be 4 to 8 digits');
      const staff = { id: id(), name: String(body.name || 'Owner').trim().slice(0, 40) || 'Owner', role: 'owner', pin: body.pin };
      const storeName = String(body.storeName || '').trim().slice(0, 60);
      if (storeName) db.settings.storeName = storeName;
      db.staff.push(staff);
      return open({ role: 'owner', staffId: staff.id, name: staff.name });
    }],
    'POST /api/login': ['public', ({ body }) => {
      const staff = db.staff.find((s) => s.pin === String(body.pin || ''));
      if (!staff) fail(401, 'Wrong PIN');
      return open({ role: staff.role, staffId: staff.id, name: staff.name });
    }],
    'POST /api/logout': ['kiosk', ({ token }) => (db.sessions.delete(token), { ok: true })],
    'GET /api/session': ['kiosk', ({ session }) => info(session)],
    'POST /api/kiosk/start': ['cashier', ({ token }) => (db.sessions.delete(token), open({ role: 'kiosk', name: 'Kiosk' }))],
    'GET /api/catalog': ['kiosk', () => copy(db.products.filter((p) => p.active))],
    'GET /api/products': ['owner', () => copy(db.products)],
    'POST /api/products': ['owner', ({ body }) => {
      const name = String(body.name || '').trim().slice(0, 60);
      if (!name) fail(400, 'name is required');
      if (!cents(body.priceCents)) fail(400, 'price is not valid');
      const p = { sku: id().slice(0, 8), name, priceCents: body.priceCents, active: true };
      db.products.push(p);
      return copy(p);
    }],
    'POST /api/products/:id': ['owner', ({ id: sku, body }) => {
      const p = db.products.find((x) => x.sku === sku) || fail(404, 'product not found');
      if (body.name !== undefined) { const n = String(body.name).trim().slice(0, 60); if (!n) fail(400, 'name is required'); p.name = n; }
      if (body.priceCents !== undefined) { if (!cents(body.priceCents)) fail(400, 'price is not valid'); p.priceCents = body.priceCents; }
      if (body.active !== undefined) p.active = Boolean(body.active);
      return copy(p);
    }],
    'GET /api/settings': ['owner', () => ({ ...db.settings, demo: true, helcimConnected: false, staff: db.staff.map((s) => ({ id: s.id, name: s.name, role: s.role })) })],
    'POST /api/settings': ['owner', ({ body }) => {
      const s = { ...db.settings };
      if (body.storeName !== undefined) { s.storeName = String(body.storeName).trim().slice(0, 60); if (!s.storeName) fail(400, 'store name is required'); }
      if (body.taxName !== undefined) s.taxName = String(body.taxName).trim().slice(0, 12) || 'Tax';
      if (body.taxBps !== undefined) { if (!Number.isInteger(body.taxBps) || body.taxBps < 0 || body.taxBps > 3000) fail(400, 'tax rate must be between 0% and 30%'); s.taxBps = body.taxBps; }
      if (body.settlementDefault !== undefined) s.settlementDefault = body.settlementDefault === 'keep' ? 'keep' : 'convert';
      if (body.merchantWallet !== undefined) { const w = String(body.merchantWallet).trim(); if (w && !/^[1-9A-HJ-NP-Za-km-z]{32,44}$/.test(w)) fail(400, 'That is not a Solana wallet address'); s.merchantWallet = w; }
      if (body.piWallet !== undefined) { const w = String(body.piWallet).trim(); if (w && !/^G[A-Z2-7]{55}$/.test(w)) fail(400, 'That is not a Pi wallet address (starts with G, 56 characters)'); s.piWallet = w; }
      db.settings = s;
      return copy(s);
    }],
    'POST /api/staff': ['owner', ({ body }) => {
      const name = String(body.name || '').trim().slice(0, 40);
      if (!name) fail(400, 'name is required');
      if (!pinOk(body.pin)) fail(400, 'PIN must be 4 to 8 digits');
      if (db.staff.some((s) => s.pin === body.pin)) fail(409, 'That PIN is already in use. Choose another.');
      const staff = { id: id(), name, role: body.role === 'owner' ? 'owner' : 'cashier', pin: body.pin };
      db.staff.push(staff);
      return { id: staff.id, name, role: staff.role };
    }],
    'POST /api/staff/:id/remove': ['owner', ({ id: sid, session }) => {
      if (sid === session.staffId) fail(409, 'You cannot remove yourself');
      db.staff = db.staff.filter((s) => s.id !== sid);
      for (const [t, s] of db.sessions) if (s.staffId === sid) db.sessions.delete(t);
      return { ok: true };
    }],
    'GET /api/orders': ['cashier', () => [...db.orders.values()].reverse().map(copy)],
    'GET /api/report': ['cashier', ({ query }) => {
      const from = query.get('from'); const to = query.get('to');
      const paid = [...db.orders.values()].filter((o) => o.status === 'paid' && o.paidAt >= from && o.paidAt < to);
      const methods = {}; const toConvert = [];
      for (const o of paid) {
        const p = o.payment; const key = p.method === 'crypto' ? p.token : p.method;
        const m = (methods[key] = methods[key] || { count: 0, cents: 0, received: 0 });
        m.count += 1; m.cents += o.totalCents; m.received += p.method === 'crypto' ? p.received : 0;
        if (o.settlement.type === 'convert') toConvert.push({ number: o.number, token: p.token, amountDisplay: p.amountDisplay, estCadCents: o.settlement.estCadCents, status: o.settlement.status });
      }
      const byArtist = {};
      for (const o of paid) if (o.artist) { const a = (byArtist[o.artist] = byArtist[o.artist] || { count: 0, cents: 0, tipCents: 0 }); a.count += 1; a.cents += o.subtotalCents; a.tipCents += o.tipCents || 0; }
      return { from, to, count: paid.length, totalCents: paid.reduce((a, o) => a + o.totalCents, 0), taxCents: paid.reduce((a, o) => a + o.taxCents, 0), tipCents: paid.reduce((a, o) => a + (o.tipCents || 0), 0), depositCents: paid.reduce((a, o) => a + (o.depositCents || 0), 0), byArtist, methods, toConvert, alerts: [] };
    }],
    'POST /api/orders': ['kiosk', ({ body, session }) => {
      const items = (body.items || []).map((l) => {
        const p = db.products.find((c) => c.sku === l.sku && c.active) || fail(400, 'An item in the cart is no longer sold');
        return { sku: p.sku, name: p.name, priceCents: p.priceCents, qty: l.qty };
      });
      if (!items.length) fail(400, 'cart is empty');
      const s = db.settings;
      const subtotalCents = items.reduce((a, l) => a + l.priceCents * l.qty, 0);
      const taxCents = Math.round((subtotalCents * s.taxBps) / 10000);
      const number = db.nextNumber++;
      const o = { id: id(), number, invoiceNumber: `POS-${number}`, createdAt: now(), soldBy: session.name, items, taxName: s.taxName, taxBps: s.taxBps, subtotalCents, taxCents, totalCents: subtotalCents + taxCents, status: 'open' };
      db.orders.set(o.id, o);
      return copy(o);
    }],
    'GET /api/orders/:id': ['kiosk', ({ id: oid }) => copy(need(oid))],
    'POST /api/orders/:id/pay/cash': ['cashier', ({ id: oid, body }) => {
      const o = need(oid); payable(o);
      if (!(body.tenderedCents >= o.totalCents)) fail(400, 'not enough cash');
      Object.assign(o, { status: 'paid', paidAt: now(), payment: { method: 'cash', tenderedCents: body.tenderedCents, changeCents: body.tenderedCents - o.totalCents, status: 'confirmed' }, settlement: { type: 'cash', status: 'in_drawer' } });
      afterPaid(o);
      return copy(o);
    }],
    'POST /api/orders/:id/pay/card': ['kiosk', ({ id: oid }) => {
      const o = need(oid); payable(o);
      Object.assign(o, { status: 'awaiting_payment', payment: { method: 'card', status: 'sent_to_terminal' } });
      setTimeout(() => {
        if (o.status !== 'awaiting_payment' || o.payment.method !== 'card') return;
        Object.assign(o, { status: 'paid', paidAt: now(), payment: { method: 'card', status: 'approved', cardType: 'VISA', last4: '4242' }, settlement: { type: 'helcim', status: 'deposit_by_helcim' } });
        afterPaid(o);
      }, 3000);
      return copy(o);
    }],
    'POST /api/orders/:id/pay/crypto': ['kiosk', async ({ id: oid, body, session }) => {
      const o = need(oid); payable(o);
      const s = db.settings;
      const token = body.token === 'PI' ? 'PI' : 'USDC';
      const staffChoice = session.role !== 'kiosk' && (body.settlement === 'keep' || body.settlement === 'convert');
      const base = { method: 'crypto', status: 'waiting', token, settlement: staffChoice ? body.settlement : s.settlementDefault, quotedAt: now(), expiresAt: new Date(Date.now() + 120000).toISOString() };
      let qrText;
      if (token === 'PI') {
        if (!s.piWallet) fail(400, 'Pi is not set up for this store');
        const units = Math.ceil((o.totalCents / 100 / CAD_PER_PI) * 100 - 1e-9);
        o.payment = { ...base, network: 'pi-demo', amount: units * 100000, amountDisplay: (units / 100).toFixed(2), cadRate: CAD_PER_PI, recipient: s.piWallet, memo: `P${o.number}-${rand(4, 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789')}` };
        qrText = s.piWallet;
      } else {
        if (!s.merchantWallet) fail(400, 'USDC is not set up for this store');
        const c = Math.ceil(o.totalCents / CAD_PER_USD - 1e-9);
        const reference = rand(43, '123456789ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz');
        qrText = `solana:${s.merchantWallet}?amount=${(c / 100).toFixed(2)}&spl-token=${USDC_MINT}&reference=${reference}&label=${encodeURIComponent(s.storeName)}&message=Order%20${o.number}`;
        o.payment = { ...base, network: 'solana-demo', amount: c * 10000, amountDisplay: (c / 100).toFixed(2), cadRate: CAD_PER_USD, recipient: s.merchantWallet, reference, url: qrText };
      }
      o.status = 'awaiting_payment';
      const qr = await QRCode.toDataURL(qrText, { margin: 1, width: 360, errorCorrectionLevel: 'M' });
      return { ...copy(o), qr };
    }],
    'POST /api/orders/:id/settlement': ['cashier', ({ id: oid, body }) => {
      const o = need(oid);
      if (o.status !== 'awaiting_payment' || o.payment.method !== 'crypto') fail(409, 'no crypto payment waiting');
      o.payment.settlement = body.settlement === 'keep' ? 'keep' : 'convert';
      return copy(o);
    }],
    'POST /api/orders/:id/cancel-payment': ['kiosk', ({ id: oid }) => {
      const o = need(oid);
      if (o.status !== 'awaiting_payment') fail(409, 'no payment in progress');
      o.status = 'open'; o.payment = { method: o.payment.method, token: o.payment.token, status: 'cancelled' };
      return copy(o);
    }],
    'POST /api/orders/:id/simulate-crypto': ['kiosk', ({ id: oid }) => {
      const o = need(oid);
      if (o.status !== 'awaiting_payment' || o.payment.method !== 'crypto') fail(409, 'no crypto payment waiting');
      const p = o.payment;
      Object.assign(o, { status: 'paid', paidAt: now() });
      Object.assign(p, { status: 'confirmed', received: p.amount, signature: `demo-${id()}` });
      o.settlement = p.settlement === 'keep' ? { type: 'keep', status: 'in_wallet', wallet: p.recipient }
        : { type: 'convert', status: 'queued', provider: p.token === 'PI' ? 'demo exchange (PI/CAD)' : 'demo USDC off-ramp', estCadCents: estCad(p) };
      afterPaid(o);
      return copy(o);
    }],
    // Rewards: kept in memory only; the demo pretends Sellbird accepted each opted-in contact.
    'POST /api/rewards/join': ['kiosk', ({ body }) => {
      const email = String(body.email || '').trim().toLowerCase();
      const digits = String(body.phone || '').replace(/\D/g, '');
      const phone = digits ? `+${digits.length === 10 ? '1' + digits : digits}` : '';
      if (!email && !phone) fail(400, 'Enter an email or a phone number');
      if (email && !/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email)) fail(400, 'That email address does not look right');
      if (phone && (phone.length < 12 || phone.length > 16)) fail(400, 'That phone number does not look right');
      let m = (email && db.members.find((x) => x.email === email)) || (phone && db.members.find((x) => x.phone === phone));
      if (!m) { m = { id: id(), name: '', email: '', phone: '', marketing: false, points: 0, visits: 0, joinedAt: now(), sync: { status: 'not_opted_in' } }; db.members.push(m); }
      m.name = String(body.name || '').trim().slice(0, 60) || m.name;
      m.email = email || m.email; m.phone = phone || m.phone;
      const plate = String(body.plate || '').toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 10);
      m.plate = plate || m.plate || '';
      if (body.marketingOptIn === true) { m.marketing = true; m.consent = { at: now() }; m.sync = { status: 'synced' }; }
      const o = db.orders.get(body.orderId);
      let pointsAdded = 0;
      if (o && o.status === 'paid' && !o.rewardsMemberId) { pointsAdded = Math.floor(o.totalCents / 100); m.points += pointsAdded; m.visits += 1; o.rewardsMemberId = m.id; extendPass(m, o); }
      return { joined: true, pointsAdded, marketing: body.marketingOptIn === true };
    }],
    // Staff find a returning customer by phone, email or licence plate.
    'GET /api/customers/find': ['cashier', ({ query }) => {
      const q = String(query.get('q') || '').trim().toLowerCase();
      if (q.length < 3) fail(400, 'Type at least 3 letters or digits');
      const digits = q.replace(/\D/g, ''); const plate = q.toUpperCase().replace(/[^A-Z0-9]/g, '');
      return copy(db.members.filter((m) => (m.email && m.email.includes(q)) || (digits.length >= 3 && m.phone.includes(digits)) || (plate.length >= 3 && (m.plate || '').includes(plate)) || (m.name && m.name.toLowerCase().includes(q))).slice(0, 5));
    }],
    // Before payment: tip, deposit already paid, artist, and the customer the sale belongs to.
    'POST /api/orders/:id/adjust': ['kiosk', ({ id: oid, body, session }) => {
      const o = need(oid);
      if (o.status !== 'open') fail(409, 'Cancel the payment in progress first');
      if (body.tipCents !== undefined) { if (!cents(body.tipCents)) fail(400, 'tip is not valid'); o.tipCents = body.tipCents; }
      if (session.role !== 'kiosk') {
        if (body.depositCents !== undefined) { if (!cents(body.depositCents)) fail(400, 'deposit is not valid'); o.depositCents = body.depositCents; }
        if (body.artist !== undefined) o.artist = String(body.artist).slice(0, 40);
        if (body.customerId !== undefined) o.customerId = body.customerId && (db.members.find((m) => m.id === body.customerId) || fail(404, 'customer not found')).id;
      }
      recalc(o);
      return copy(o);
    }],
    'GET /api/rewards': ['owner', () => {
      const n = (st) => db.members.filter((m) => m.sync.status === st).length;
      return copy({ members: db.members.length, optedIn: db.members.filter((m) => m.marketing).length, synced: n('synced'), waiting: 0, failed: 0, sellbirdConnected: false, list: [...db.members].reverse() });
    }],
    'POST /api/rewards/:id/opt-out': ['owner', ({ id: mid }) => {
      const m = db.members.find((x) => x.id === mid) || fail(404, 'member not found');
      m.marketing = false;
      return copy(m);
    }],
    'POST /api/rewards/:id/retry': ['owner', ({ id: mid }) => copy(db.members.find((x) => x.id === mid) || fail(404, 'member not found'))],
  };

  async function call(method, fullPath, body, token) {
    const [path, qs] = fullPath.split('?');
    const parts = path.split('/');
    let key = `${method} ${path}`;
    let rid;
    if (!routes[key] && parts.length >= 4) {
      rid = decodeURIComponent(parts[3]);
      key = `${method} ${['', 'api', parts[2], ':id', ...parts.slice(4)].join('/')}`;
    }
    const route = routes[key] || fail(404, 'not found');
    const session = db.sessions.get(token);
    if (RANK[route[0]] > 0) {
      if (!session) fail(401, 'Sign in first');
      if (RANK[session.role] < RANK[route[0]]) fail(403, 'You are not allowed to do that');
    }
    return route[1]({ id: rid, body: body || {}, session, token, query: new URLSearchParams(qs || '') });
  }
  return { call };
})();
