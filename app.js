'use strict';

/* ================= Cloud connection ================= */
// Paste your own project URL and publishable key between the quotes.
const SUPABASE_URL = 'https://pzgbwpubcgjeizrzbeae.supabase.co';
const SUPABASE_KEY = 'sb_publishable_cXoVwZhAeMncubYskuuerQ_nyCUrxDE';

let sb = null;
let user = null;
let role = 'business';
let bootError = '';
try {
  sb = window.supabase.createClient(SUPABASE_URL, SUPABASE_KEY);
} catch (e) {
  bootError = 'Could not start the cloud connection. Check the URL and key at the top of app.js.';
}

/* ================= Config & data ================= */
const KEY = 'flowcore_demo_v1';
const LOW_STOCK = 5;
const STORE = { sale: 'sales', expense: 'expenses', product: 'inventory', customer: 'customers' };
const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
const OWNER = 'Issahaku Siiba Wahidu';

// Which pages each kind of account can open.
const PAGES_FOR = {
  business: [
    { id: 'dashboard', label: 'Home', icon: '▦' },
    { id: 'sales', label: 'Sales', icon: '↗' },
    { id: 'inventory', label: 'Stock', icon: '▤' },
    { id: 'market', label: 'Market', icon: '⌂' },
    { id: 'inbox', label: 'Inbox', icon: '✉' },
    { id: 'more', label: 'More', icon: '⋯' }
  ],
  customer: [
    { id: 'market', label: 'Market', icon: '⌂' },
    { id: 'inbox', label: 'Sent', icon: '✉' },
    { id: 'plan', label: 'About', icon: 'ⓘ' }
  ]
};
// Pages reached from the More tab (business only).
const MORE_PAGES = [
  { id: 'customers', label: 'Customers', icon: '♙' },
  { id: 'expenses', label: 'Expenses', icon: '↘' },
  { id: 'reports', label: 'Reports', icon: '▥' },
  { id: 'plan', label: 'Subscription', icon: '★' }
];
PAGES_FOR.business.push(...MORE_PAGES.map(p => ({ ...p, hidden: true })));

const initial = () => ({
  sales: [], expenses: [], customers: [],
  inventory: [{ id: 1, name: 'Sample product', sku: 'SKU-001', qty: 12, price: 45, photo: '' }]
});

// Safe load: corrupted or missing data never crashes the app.
function normalize(raw) {
  const base = initial();
  if (!raw || typeof raw !== 'object') return base;
  Object.values(STORE).forEach(k => { base[k] = Array.isArray(raw[k]) ? raw[k] : []; });
  return base;
}
let db = initial();

/* ================= Undo / redo ================= */
const undoStack = [];
const redoStack = [];
const snap = () => JSON.stringify(db);
function pushUndo() {
  undoStack.push(snap());
  if (undoStack.length > 50) undoStack.shift();
  redoStack.length = 0;
}
function updateUndoButtons() {
  const u = document.querySelector('#undo'), r = document.querySelector('#redo');
  if (u) u.disabled = undoStack.length === 0;
  if (r) r.disabled = redoStack.length === 0;
}
function undo() {
  if (!undoStack.length) return;
  redoStack.push(snap());
  db = normalize(JSON.parse(undoStack.pop()));
  save(); syncListings(); show(); toast('Undone');
}
function redo() {
  if (!redoStack.length) return;
  undoStack.push(snap());
  db = normalize(JSON.parse(redoStack.pop()));
  save(); syncListings(); show(); toast('Redone');
}

// Cloud load: reads this user's own row.
async function load() {
  try {
    const { data, error } = await sb.from('flowcore_data').select('data').eq('user_id', user.id).maybeSingle();
    if (error) throw error;
    if (data) return normalize(data.data);
    let local = null;
    try { local = JSON.parse(localStorage.getItem(KEY) || 'null'); } catch (e) { local = null; }
    return normalize(local);
  } catch (e) {
    toast('Could not load your data. Check your connection.');
    return initial();
  }
}

// Cloud save: writes this user's own row, one write at a time.
let saving = Promise.resolve();
function save() {
  if (!sb || !user || role !== 'business') return;
  const snapshot = JSON.parse(JSON.stringify(db));
  setStatus('Saving…');
  saving = saving.then(async () => {
    const { error } = await sb.from('flowcore_data')
      .upsert({ user_id: user.id, data: snapshot, updated_at: new Date().toISOString() });
    if (error) { setStatus('Not saved'); toast('Could not save to the cloud. Check your connection.'); }
    else setStatus('Saved to the cloud');
  });
}
function setStatus(text) {
  const s = document.querySelector('#status');
  if (s) s.innerHTML = '<i></i> ' + text;
}

/* ================= Helpers ================= */
const $ = s => document.querySelector(s);
const content = $('#content');
let page = 'dashboard';
let query = '';
let current = { type: null, id: null };

// Escape every piece of user text before it goes into innerHTML (prevents XSS).
const esc = s => String(s ?? '').replace(/[&<>"']/g, c =>
  ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const money = n => new Intl.NumberFormat('en-GH', { style: 'currency', currency: 'GHS', maximumFractionDigits: 2 }).format(Number(n) || 0);
const dateFmt = d => {
  const x = new Date(d + 'T00:00:00');
  return isNaN(x) ? '—' : x.toLocaleDateString('en-GH', { day: 'numeric', month: 'short', year: 'numeric' });
};
const today = () => { const d = new Date(); return new Date(d - d.getTimezoneOffset() * 6e4).toISOString().slice(0, 10); };
const sum = (list, key) => list.reduce((a, x) => a + (Number(x[key]) || 0), 0);
const prod = id => db.inventory.find(p => p.id === id);
const units = () => db.inventory.reduce((a, p) => a + (Number(p.qty) || 0), 0);
const matches = (...vals) => !query || vals.join(' ').toLowerCase().includes(query.toLowerCase());
const byDateDesc = (a, b) => String(b.date).localeCompare(String(a.date));

let toastTimer;
function toast(msg) {
  const t = $('#toast');
  t.textContent = msg;
  t.classList.add('show');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => t.classList.remove('show'), 2600);
}

/* ================= UI building blocks ================= */
function heading(title, desc, type) {
  const tools = type
    ? `<div class="heading-actions"><input class="search" id="search" type="search" placeholder="Search…" value="${esc(query)}" aria-label="Search ${esc(title)}"><button class="btn primary" data-act="add" data-type="${type}">＋ ${{ sale: 'Record sale', expense: 'Add expense', product: 'Add product', customer: 'Add customer' }[type]}</button></div>`
    : '';
  return `<div class="page-heading"><div><h1>${title}</h1><p>${desc}</p></div>${tools}</div>`;
}
const stat = (label, value, foot, icon) =>
  `<div class="stat-card"><span class="stat-icon">${icon}</span><div class="stat-label">${label}</div><div class="stat-value">${value}</div><div class="stat-foot">${foot}</div></div>`;

function table(headers, rows) {
  const empty = `<tr><td colspan="${headers.length}"><div class="empty">${query ? 'No matching records.' : 'Nothing here yet. Add your first record.'}</div></td></tr>`;
  return `<div class="table-wrap"><table class="table"><thead><tr>${headers.map(h => `<th>${h}</th>`).join('')}</tr></thead><tbody>${rows.length ? rows.join('') : empty}</tbody></table></div>`;
}
const actions = (type, id) =>
  `<td class="actions"><button class="link" data-act="edit" data-type="${type}" data-id="${id}">Edit</button><button class="link danger" data-act="del" data-type="${type}" data-id="${id}">Delete</button></td>`;

/* ================= Pages ================= */
function monthly(list) {
  const year = new Date().getFullYear(), totals = Array(12).fill(0);
  list.forEach(x => {
    const d = new Date(x.date + 'T00:00:00');
    if (d.getFullYear() === year) totals[d.getMonth()] += Number(x.amount) || 0;
  });
  return totals;
}

function dashboard() {
  const revenue = sum(db.sales, 'amount'), expenses = sum(db.expenses, 'amount');
  const latest = [
    ...db.sales.map(s => ({ type: 'Sale', desc: s.customer || 'Walk-in', amount: Number(s.amount), date: s.date, icon: '↗' })),
    ...db.expenses.map(e => ({ type: 'Expense', desc: e.category, amount: -Number(e.amount), date: e.date, icon: '↘' }))
  ].sort(byDateDesc).slice(0, 5);

  const s = monthly(db.sales), e = monthly(db.expenses);
  const max = Math.max(...s, ...e, 1);
  const h = v => (v > 0 ? Math.max(3, v / max * 100) : 0);
  const hasData = Math.max(...s, ...e) > 0;

  content.innerHTML = heading('Dashboard', 'Your business overview at a glance.') +
    `<div class="cards">${stat('Total revenue', money(revenue), `${db.sales.length} recorded sales`, '↗')}${stat('Total expenses', money(expenses), `${db.expenses.length} recorded expenses`, '↘')}${stat('Net balance', money(revenue - expenses), 'Revenue minus expenses', '◈')}${stat('Inventory units', units(), `${db.inventory.length} products tracked`, '▤')}</div>
    <div class="grid-two">
      <div class="panel"><div class="panel-head"><h2>Business activity</h2><small>${new Date().getFullYear()} · from your records</small></div>
        <div class="chart">${MONTHS.map((m, i) => `<div class="bar-group"><div class="bar" style="height:${h(s[i])}%" title="Sales ${esc(money(s[i]))}"></div><div class="bar second" style="height:${h(e[i])}%" title="Expenses ${esc(money(e[i]))}"></div><span class="bar-label">${m}</span></div>`).join('')}</div>
        <div class="chart-legend"><span><i></i>Sales</span><span><i class="light"></i>Expenses</span></div>
        ${hasData ? '' : '<p class="chart-empty">Record a sale or expense to see your monthly chart.</p>'}
      </div>
      <div class="panel"><div class="panel-head"><h2>Recent activity</h2><small>Latest records</small></div>
        <div class="activity">${latest.length ? latest.map(x => `<div class="activity-row"><div class="activity-icon">${x.icon}</div><div><strong>${x.type} · ${esc(x.desc)}</strong><small>${dateFmt(x.date)}</small></div><span class="activity-amount" style="color:${x.amount < 0 ? 'var(--red)' : 'var(--green)'}">${x.amount < 0 ? '−' : '+'}${money(Math.abs(x.amount))}</span></div>`).join('') : '<div class="empty">Your recent activity will appear here.</div>'}</div>
      </div>
    </div>`;
}

function salesPage() {
  const rows = db.sales.filter(s => matches(s.customer, s.description, prod(s.productId)?.name))
    .sort(byDateDesc)
    .map(s => `<tr><td>${dateFmt(s.date)}</td><td>${esc(s.customer || 'Walk-in')}</td><td>${esc(s.description || prod(s.productId)?.name || 'Sale')}${s.productId ? ` <small>× ${esc(s.qty)}</small>` : ''}</td><td><strong>${money(s.amount)}</strong></td>${actions('sale', s.id)}</tr>`);
  content.innerHTML = heading('Sales', 'Record and track revenue.', 'sale') +
    `<div class="cards">${stat('Sales total', money(sum(db.sales, 'amount')), `${db.sales.length} transactions`, '↗')}${stat('Average sale', money(db.sales.length ? sum(db.sales, 'amount') / db.sales.length : 0), 'Average per transaction', '◈')}</div>` +
    table(['Date', 'Customer', 'Description', 'Amount', ''], rows);
}

function expensesPage() {
  const rows = db.expenses.filter(e => matches(e.category, e.description))
    .sort(byDateDesc)
    .map(e => `<tr><td>${dateFmt(e.date)}</td><td>${esc(e.category)}</td><td>${esc(e.description || '—')}</td><td><strong style="color:var(--red)">${money(e.amount)}</strong></td>${actions('expense', e.id)}</tr>`);
  content.innerHTML = heading('Expenses', 'Understand where your money goes.', 'expense') +
    `<div class="cards">${stat('Expenses total', money(sum(db.expenses, 'amount')), `${db.expenses.length} entries`, '↘')}${stat('Expense categories', new Set(db.expenses.map(e => e.category)).size, 'Categories used', '▦')}</div>` +
    table(['Date', 'Category', 'Description', 'Amount', ''], rows);
}

function inventoryPage() {
  const value = db.inventory.reduce((a, p) => a + (Number(p.qty) || 0) * (Number(p.price) || 0), 0);
  const rows = db.inventory.filter(p => matches(p.name, p.sku))
    .map(p => `<tr><td>${p.photo ? `<img class="thumb" src="${esc(p.photo)}" alt="">` : ''}</td><td><strong>${esc(p.name)}</strong></td><td>${esc(p.sku || '—')}</td><td>${esc(p.qty)}</td><td>${money(p.price)}</td><td><span class="tag" style="${p.qty < LOW_STOCK ? 'background:#fff1ed;color:#d25a43' : ''}">${p.qty < LOW_STOCK ? 'Low stock' : 'In stock'}</span></td>${actions('product', p.id)}</tr>`);
  content.innerHTML = heading('Inventory', 'Keep track of products and stock.', 'product') +
    `<div class="cards">${stat('Products', db.inventory.length, 'Items in catalogue', '▤')}${stat('Units in stock', units(), 'Across all products', '▦')}${stat('Stock value', money(value), 'Based on selling price', '◈')}</div>` +
    table(['Photo', 'Product', 'SKU', 'Quantity', 'Unit price', 'Status', ''], rows);
}

function customersPage() {
  const rows = db.customers.filter(c => matches(c.name, c.phone, c.email))
    .map(c => `<tr><td><strong>${esc(c.name)}</strong></td><td>${esc(c.phone || '—')}</td><td>${esc(c.email || '—')}</td><td>${dateFmt(c.date)}</td>${actions('customer', c.id)}</tr>`);
  content.innerHTML = heading('Customers', 'Manage your customer relationships.', 'customer') +
    `<div class="cards">${stat('Customers', db.customers.length, 'Saved customer records', '♙')}</div>` +
    table(['Name', 'Phone', 'Email', 'Added', ''], rows);
}

function reportsPage() {
  const rev = sum(db.sales, 'amount'), exp = sum(db.expenses, 'amount'), cats = {};
  db.expenses.forEach(e => { cats[e.category] = (cats[e.category] || 0) + Number(e.amount); });
  const breakdown = Object.keys(cats).length
    ? table(['Category', 'Total'], Object.entries(cats).sort((a, b) => b[1] - a[1]).map(([k, v]) => `<tr><td>${esc(k)}</td><td>${money(v)}</td></tr>`))
    : '<div class="empty">Record expenses to see category breakdown.</div>';
  content.innerHTML = heading('Reports', 'A simple snapshot of your financial performance.') +
    `<div class="cards">${stat('Revenue', money(rev), 'All recorded sales', '↗')}${stat('Expenses', money(exp), 'All recorded expenses', '↘')}${stat('Net result', money(rev - exp), 'Revenue less expenses', '◈')}${stat('Net margin', rev ? ((rev - exp) / rev * 100).toFixed(1) + '%' : '—', 'Net result ÷ revenue', '％')}</div>
    <div class="panel"><div class="panel-head"><h2>Expense breakdown</h2></div>${breakdown}</div>
    <div class="panel" style="margin-top:16px"><div class="panel-head"><h2>Backup &amp; restore</h2></div>
      <p class="hint">Your data is saved to your account in the cloud. You can still download a backup file for your own records, and import it to restore.</p>
      <div class="report-actions"><button class="btn primary" data-act="export">⬇ Download backup</button><button class="btn secondary" data-act="import">⬆ Import backup</button><input type="file" id="import-file" accept="application/json,.json" hidden></div>
    </div>
    <div class="report-note"><strong>Note:</strong> These are basic management figures based only on records entered in this demo. They are not audited accounts or tax reports.</div>`;
}

const PAGES = { dashboard, sales: salesPage, expenses: expensesPage, inventory: inventoryPage, customers: customersPage, market: marketPage, inbox: inboxPage, reports: reportsPage, plan: planPage };

function show() {
  if (!(PAGES_FOR[role] || []).some(p => p.id === page)) page = role === 'customer' ? 'market' : 'dashboard';
  const label = (PAGES_FOR[role].find(p => p.id === page) || {}).label || 'Home';
  $('#crumb').textContent = label;
  buildNav();
  (PAGES[page] || dashboard)();
  updateUndoButtons();
 /* ================= Forms (add / edit) ================= */
function formConfig(type, r = {}) {
  const f = (name, label, t, value, extra = {}) => ({ name, label, type: t, value, ...extra });
  const editing = !!r.id;
  return {
    sale: {
      title: editing ? 'Edit sale' : 'Record sale',
      fields: [
        f('date', 'Date', 'date', r.date || today(), { required: true }),
        f('customer', 'Customer name', 'text', r.customer || '', { list: 'cust-list' }),
        f('productId', 'Product (optional, deducts stock)', 'select', r.productId || '',
          { options: [['', '— None —'], ...db.inventory.map(p => [p.id, `${p.name} (${p.qty} in stock)`])] }),
        f('qty', 'Quantity', 'number', r.qty || 1, { step: '1', min: 1 }),
        f('description', 'Description', 'text', r.description || ''),
        f('amount', 'Amount (GHS)', 'number', r.amount ?? '', { required: true, min: 0.01 })
      ]
    },
    expense: {
      title: editing ? 'Edit expense' : 'Add expense',
      fields: [
        f('date', 'Date', 'date', r.date || today(), { required: true }),
        f('category', 'Category', 'text', r.category || 'General', { required: true }),
        f('description', 'Description', 'text', r.description || ''),
        f('amount', 'Amount (GHS)', 'number', r.amount ?? '', { required: true, min: 0.01 })
      ]
    },
    product: {
      title: editing ? 'Edit product' : 'Add product',
      fields: [
        f('name', 'Product name', 'text', r.name || '', { required: true }),
        f('sku', 'SKU / code', 'text', r.sku || ''),
        f('qty', 'Quantity', 'number', r.qty ?? 0, { step: '1' }),
        f('price', 'Unit price (GHS)', 'number', r.price ?? 0),
        f('photoFile', 'Photo of the stock (optional)', 'file', '')
      ]
    },
    customer: {
      title: editing ? 'Edit customer' : 'Add customer',
      fields: [
        f('name', 'Customer name', 'text', r.name || '', { required: true }),
        f('phone', 'Phone', 'tel', r.phone || ''),
        f('email', 'Email', 'email', r.email || '')
      ]
    }
  }[type];
}

function fieldHtml(f) {
  if (f.type === 'select') {
    return `<label class="field"><span>${f.label}</span><select name="${f.name}">${f.options.map(([v, l]) => `<option value="${esc(v)}"${String(v) === String(f.value) ? ' selected' : ''}>${esc(l)}</option>`).join('')}</select></label>`;
  }
  const num = f.type === 'number' ? ` step="${f.step || '0.01'}" min="${f.min ?? 0}"` : '';
  const list = f.list ? ` list="${f.list}"` : '';
  if (f.type === 'file') return `<label class="field"><span>${f.label}</span><input name="${f.name}" type="file" accept="image/*"></label>`;
  return `<label class="field"><span>${f.label}</span><input name="${f.name}" type="${f.type}" value="${esc(f.value)}"${f.required ? ' required' : ''}${num}${list}></label>`;
}

function openForm(type, id = null) {
  const rec = id ? db[STORE[type]].find(r => r.id === id) : null;
  if (id && !rec) return;
  const cfg = formConfig(type, rec || {});
  current = { type, id };
  $('#modal-title').textContent = cfg.title;
  const datalist = type === 'sale' ? `<datalist id="cust-list">${db.customers.map(c => `<option value="${esc(c.name)}">`).join('')}</datalist>` : '';
  $('#modal-fields').innerHTML = cfg.fields.map(fieldHtml).join('') + datalist;
  $('#modal').showModal();
}

// Validates and writes a record. Returns an error message, or '' on success.
function commit(type, id, d) {
  const list = db[STORE[type]];
  const old = id ? list.find(r => r.id === id) : null;
  const text = k => String(d[k] ?? '').trim();
  let rec;

  if (type === 'sale') {
    const amount = Number(d.amount), pid = d.productId ? Number(d.productId) : null;
    const qty = Math.max(1, Math.floor(Number(d.qty) || 1));
    if (!(amount > 0)) return 'Enter an amount greater than 0.';
    if (pid) {
      const p = prod(pid);
      if (!p) return 'That product no longer exists.';
      const available = p.qty + (old && old.productId === pid ? old.qty : 0);
      if (qty > available) return `Only ${available} in stock for ${p.name}.`;
    }
    if (old && old.productId) { const op = prod(old.productId); if (op) op.qty += old.qty || 1; } // restore old stock
    if (pid) prod(pid).qty -= qty;                                                                 // apply new stock
    rec = { date: d.date || today(), customer: text('customer'), productId: pid, qty: pid ? qty : 1, description: text('description'), amount };
  } else if (type === 'expense') {
    const amount = Number(d.amount);
    if (!(amount > 0)) return 'Enter an amount greater than 0.';
    rec = { date: d.date || today(), category: text('category') || 'General', description: text('description'), amount };
  } else if (type === 'product') {
    rec = { name: text('name'), sku: text('sku'), qty: Math.max(0, Math.floor(Number(d.qty) || 0)), price: Math.max(0, Number(d.price) || 0), photo: old ? old.photo || '' : '' };
  } else {
    rec = { name: text('name'), phone: text('phone'), email: text('email'), date: old ? old.date : today() };
  }

  if (old) Object.assign(old, rec); else list.push({ id: Date.now(), ...rec });
  return '';
}

function remove(type, id) {
  const key = STORE[type], rec = db[key].find(r => r.id === id);
  if (!rec) return;
  const warn = type === 'sale' && rec.productId ? ' Its stock will be restored.' : '';
  if (!confirm(`Delete this ${type}?${warn}`)) return;
  if (type === 'sale' && rec.productId) { const p = prod(rec.productId); if (p) p.qty += rec.qty || 1; }
  pushUndo();
  db[key] = db[key].filter(r => r.id !== id);
  save(); show(); toast('Deleted');
}

/* ================= Marketplace ================= */
let profile = { business_name: 'My Business', phone: '', display_name: '', role: 'business' };
let listings = [];
let enquiries = [];
let marketQuery = '';

async function loadProfile() {
  try {
    const { data } = await sb.from('business_profiles').select('*').eq('user_id', user.id).maybeSingle();
    if (data) { profile = { ...profile, ...data }; role = data.role === 'customer' ? 'customer' : 'business'; return; }
    // First login: use the account type chosen at sign-up.
    const meta = (user.user_metadata || {});
    role = meta.role === 'customer' ? 'customer' : 'business';
    const name = String(meta.name || '').trim();
    profile = { ...profile, role, business_name: role === 'business' ? (name || 'My Business') : 'Customer', display_name: role === 'customer' ? name : '', phone: String(meta.phone || '') };
    await sb.from('business_profiles').upsert({ user_id: user.id, role, business_name: profile.business_name, display_name: profile.display_name, phone: profile.phone });
  } catch (e) { /* tables may not exist yet */ }
}

async function loadListings() {
  try {
    const { data, error } = await sb.from('listings').select('*').order('created_at', { ascending: false }).limit(200);
    if (error) throw error;
    listings = data || [];
  } catch (e) { listings = null; }
  if (page === 'market') marketPage();
}
async function loadEnquiries() {
  try {
    const { data, error } = await sb.from('enquiries').select('*').order('created_at', { ascending: false }).limit(100);
    if (error) throw error;
    enquiries = data || [];
  } catch (e) { enquiries = null; }
  buildNav();
  if (page === 'inbox') inboxPage();
}

// Keeps the public listings in step with this business's own stock records.
async function syncListings() {
  if (!sb || !user || role !== 'business') return;
  try {
    const { data: existing } = await sb.from('listings').select('id,name').eq('owner_id', user.id);
    const have = new Map((existing || []).map(r => [r.id, r]));
    const rows = db.inventory.map(p => ({
      id: p.listingId || undefined, owner_id: user.id, business_name: profile.business_name, phone: profile.phone || '',
      name: p.name, price: Number(p.price) || 0, qty: Number(p.qty) || 0, photo_url: p.photo || ''
    }));
    // Update or insert one by one so each product keeps its own listing id.
    for (let i = 0; i < db.inventory.length; i++) {
      const p = db.inventory[i], row = rows[i];
      if (p.listingId && have.has(p.listingId)) {
        have.delete(p.listingId);
        await sb.from('listings').update({ business_name: row.business_name, phone: row.phone, name: row.name, price: row.price, qty: row.qty, photo_url: row.photo_url }).eq('id', p.listingId);
      } else {
        delete row.id;
        const { data } = await sb.from('listings').insert(row).select('id').single();
        if (data) p.listingId = data.id;
      }
    }
    // Remove listings for products that were deleted.
    for (const id of have.keys()) await sb.from('listings').delete().eq('id', id);
    save();
  } catch (e) { /* marketplace tables may not exist yet */ }
}

async function uploadPhoto(file) {
  if (!file || !file.size) return '';
  if (file.size > 3 * 1024 * 1024) { toast('That photo is over 3 MB. Choose a smaller one.'); return ''; }
  const ext = (file.name.split('.').pop() || 'jpg').toLowerCase().replace(/[^a-z0-9]/g, '').slice(0, 5) || 'jpg';
  const path = `${user.id}/${Date.now()}.${ext}`;
  const { error } = await sb.storage.from('stock-photos').upload(path, file, { contentType: file.type || 'image/jpeg' });
  if (error) { toast('Could not upload the photo.'); return ''; }
  return sb.storage.from('stock-photos').getPublicUrl(path).data.publicUrl;
}

const timeAgo = iso => {
  const s = Math.max(1, Math.round((Date.now() - new Date(iso).getTime()) / 1000));
  if (s < 60) return 'just now';
  if (s < 3600) return Math.floor(s / 60) + ' min ago';
  if (s < 86400) return Math.floor(s / 3600) + ' h ago';
  return new Date(iso).toLocaleDateString('en-GH', { day: 'numeric', month: 'short' });
};
const telHref = p => 'tel:' + String(p || '').replace(/[^0-9+]/g, '');

function marketPage() {
  if (listings === null) {
    content.innerHTML = heading('Market', 'Find stock from businesses on FlowCore.') + '<div class="empty">The marketplace is not set up yet. Run the marketplace setup in Supabase, then refresh.</div>';
    return;
  }
  const q = marketQuery.toLowerCase();
  const shown = listings.filter(l => !q || (l.name + ' ' + l.business_name).toLowerCase().includes(q));
  const cards = shown.map(l => {
    const mine = l.owner_id === user.id;
    const out = Number(l.qty) <= 0;
    return `<div class="shop-card"><div class="shop-photo">${l.photo_url ? `<img src="${esc(l.photo_url)}" alt="${esc(l.name)}" loading="lazy">` : '▤'}</div>
      <div class="shop-body"><h3>${esc(l.name)}</h3><div class="shop-price">${money(l.price)}</div>
      <span class="stock-tag${out ? ' out' : ''}">${out ? 'Out of stock' : `${esc(l.qty)} available`}</span>
      <div class="shop-biz">${esc(l.business_name)}</div>
      ${mine ? '<div class="shop-biz">Your listing</div>' : `<div class="shop-actions">${l.phone ? `<a class="btn secondary" href="${esc(telHref(l.phone))}">Call</a>` : ''}<button class="btn primary" data-act="ask" data-id="${l.id}">Ask</button></div>`}
      </div></div>`;
  }).join('');
  content.innerHTML = heading('Market', 'Browse stock and prices from businesses. Tap Ask to check availability, or Call to speak to the owner.') +
    `<div class="search-row"><input class="search" id="market-search" type="search" placeholder="Search products or businesses…" value="${esc(marketQuery)}" aria-label="Search the market"></div>` +
    (shown.length ? `<div class="shop-grid">${cards}</div>` : '<div class="empty">Nothing listed yet. Businesses add stock under Stock, and it appears here.</div>');
}

function inboxPage() {
  const isBiz = role === 'business';
  if (enquiries === null) {
    content.innerHTML = heading(isBiz ? 'Inbox' : 'Sent', 'Questions about stock and prices.') + '<div class="empty">Enquiries are not set up yet. Run the marketplace setup in Supabase, then refresh.</div>';
    return;
  }
  const list = enquiries.filter(e => (isBiz ? e.to_id === user.id : e.from_id === user.id));
  const rows = list.map(e => `<div class="enq"><b>${isBiz ? esc(e.from_name) : 'To a business'}</b>
    ${e.listing_name ? `<div class="about">About: ${esc(e.listing_name)}</div>` : ''}<p>${esc(e.body)}</p>
    <small>${timeAgo(e.created_at)} · <button class="link danger" data-act="delenq" data-id="${e.id}">Delete</button></small></div>`).join('');
  content.innerHTML = heading(isBiz ? 'Inbox' : 'Sent', isBiz ? 'Questions from customers and other businesses about your stock and prices.' : 'Questions you have sent to businesses.') +
    (rows || `<div class="empty">${isBiz ? 'No questions yet. They appear here when someone taps Ask on your stock.' : 'You have not asked about anything yet. Open Market and tap Ask on a product.'}</div>`);
}

function planPage() {
  const about = role === 'customer'
    ? '<ul><li>Browse stock and prices from businesses</li><li>Tap Ask to check availability</li><li>Tap Call to speak to the owner</li></ul>'
    : '<ul><li>Sales, stock, customers, expenses and reports</li><li>Photos of your stock shown in the Market</li><li>Questions from customers in your Inbox</li><li>Cloud saving with your private login, plus undo and redo</li></ul>';
  content.innerHTML = heading(role === 'customer' ? 'About' : 'Subscription', role === 'customer' ? 'About FlowCore.' : 'Plans for your business on FlowCore.') +
    `<div class="panel plan"><div class="panel-head"><h2>FlowCore ${role === 'customer' ? 'for customers' : 'Starter'}</h2><small>Current plan</small></div>
      <div class="price">Free</div>${about}</div>` +
    (role === 'business' ? '<div class="note-box"><strong>MTN Mobile Money payments are coming.</strong> Taking payments needs a payment provider that supports Ghana mobile money, a registered business account, and a secure server step, so it is not switched on yet. Nothing here will charge you.</div>' : '') +
    `<div class="panel" style="margin-top:16px;max-width:520px"><div class="panel-head"><h2>Your details</h2><small>Shown to others</small></div>
      <form id="profile-form" style="display:grid;gap:10px">
        <input class="auth-input" name="pname" value="${esc(role === 'business' ? profile.business_name : profile.display_name)}" maxlength="60" placeholder="${role === 'business' ? 'Business name' : 'Your name'}" required>
        <input class="auth-input" name="pphone" value="${esc(profile.phone || '')}" maxlength="20" placeholder="Phone number, e.g. 0244000000" inputmode="tel">
        <button class="btn primary" type="submit">Save details</button></form></div>
    <p style="margin:18px 0 0;font-size:11px;color:var(--muted)">Produced by ${OWNER}</p>`;
}

function morePage() {
  content.innerHTML = heading('More', 'Everything else in your business.') +
    `<div class="cards" style="grid-template-columns:repeat(2,1fr)">${MORE_PAGES.map(p => `<button class="stat-card" data-page="${p.id}" style="text-align:left;cursor:pointer"><span class="stat-icon">${p.icon}</span><div class="stat-value" style="font-size:17px">${p.label}</div></button>`).join('')}</div>
    <div class="panel" style="margin-top:6px"><button class="btn secondary wide" id="logout-more">Log out</button></div>`;
}
PAGES.more = morePage;

/* ================= Navigation ================= */
function buildNav() {
  const tabs = PAGES_FOR[role].filter(p => !p.hidden);
  const unread = role === 'business' && Array.isArray(enquiries) ? enquiries.filter(e => e.to_id === user.id).length : 0;
  const active = id => (page === id || (id === 'more' && MORE_PAGES.some(m => m.id === page)));
  const badge = p => (p.id === 'inbox' && unread ? `<span class="badge">${unread}</span>` : '');
  $('#nav').innerHTML = PAGES_FOR[role].filter(p => p.id !== 'more').map(p => `<button class="nav-item${page === p.id ? ' active' : ''}" data-page="${p.id}">${p.icon} <span>${p.label}</span>${badge(p)}</button>`).join('');
  const mn = $('#mobile-nav');
  mn.style.setProperty('--tabs', tabs.length);
  mn.innerHTML = tabs.map(p => `<button class="mn-item${active(p.id) ? ' active' : ''}" data-page="${p.id}"><b>${p.icon}</b><span>${p.label}${p.id === 'inbox' && unread ? `<i class="mn-badge">${unread}</i>` : ''}</span></button>`).join('');
}

/* ================= Backup ================= */
function exportBackup() {
  const blob = new Blob([JSON.stringify(db, null, 2)], { type: 'application/json' });
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob);
  a.download = `flowcore-backup-${today()}.json`;
  document.body.appendChild(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(a.href), 1000);
  toast('Backup downloaded');
}
function importBackup(file) {
  const reader = new FileReader();
  reader.onload = () => {
    try {
      const raw = JSON.parse(reader.result);
      if (!raw || typeof raw !== 'object' || !Object.values(STORE).some(k => Array.isArray(raw[k]))) throw new Error('bad');
      if (!confirm('Replace all current data with this backup?')) return;
      pushUndo(); db = normalize(raw); save(); show(); toast('Backup restored');
    } catch (e) { toast('That file is not a valid FlowCore backup.'); }
  };
  reader.readAsText(file);
} 
}
/* ================= Events ================= */
$('#undo').addEventListener('click', undo);
$('#redo').addEventListener('click', redo);

function signOut() { if (sb) sb.auth.signOut(); }
$('#logout').addEventListener('click', signOut);
$('#logout-side').addEventListener('click', signOut);

document.addEventListener('click', async e => {
  if (e.target.closest('#logout-more')) { signOut(); return; }
  const nav = e.target.closest('[data-page]');
  if (nav) { page = nav.dataset.page; query = ''; show(); window.scrollTo(0, 0); return; }

  const btn = e.target.closest('[data-act]');
  if (btn) {
    const { act, type } = btn.dataset, id = Number(btn.dataset.id) || null;
    if (act === 'add') openForm(type);
    else if (act === 'edit') openForm(type, id);
    else if (act === 'del') remove(type, id);
    else if (act === 'export') exportBackup();
    else if (act === 'import') $('#import-file').click();
    else if (act === 'ask') openAsk(id);
    else if (act === 'delenq') {
      if (!confirm('Delete this message?')) return;
      const { error } = await sb.from('enquiries').delete().eq('id', id);
      if (error) toast('Could not delete it.'); else loadEnquiries();
    }
    return;
  }
  if (e.target.closest('[data-close]')) $('#modal').close();
});

content.addEventListener('input', e => {
  if (e.target.id === 'market-search') {
    const pos = e.target.selectionStart;
    marketQuery = e.target.value; marketPage();
    const box = $('#market-search'); box.focus(); box.setSelectionRange(pos, pos);
    return;
  }
  if (e.target.id !== 'search') return;
  const pos = e.target.selectionStart;
  query = e.target.value;
  show();
  const box = $('#search');
  box.focus(); box.setSelectionRange(pos, pos);
});
content.addEventListener('change', e => {
  if (e.target.id === 'import-file' && e.target.files[0]) { importBackup(e.target.files[0]); e.target.value = ''; }
});

// Auto-fill the sale amount from product price × quantity.
$('#modal-fields').addEventListener('input', e => {
  if (current.type !== 'sale' || !['productId', 'qty'].includes(e.target.name)) return;
  const form = $('#modal-form'), p = prod(Number(form.elements.productId.value));
  if (p) form.elements.amount.value = (p.price * Math.max(1, Number(form.elements.qty.value) || 1)).toFixed(2);
});

// Ask a business about one product.
let asking = null;
function openAsk(listingId) {
  const l = (listings || []).find(x => x.id === listingId);
  if (!l) return;
  asking = l;
  current = { type: 'ask', id: null };
  $('#modal-title').textContent = 'Ask about ' + l.name;
  $('#modal-fields').innerHTML = `<label class="field"><span>Your question to ${esc(l.business_name)}</span><input name="body" value="Is this still available, and is the price ${esc(money(l.price))} firm?" maxlength="300" required></label>`;
  $('#modal').showModal();
}

$('#modal-form').addEventListener('submit', async e => {
  e.preventDefault();
  const data = Object.fromEntries(new FormData(e.target));

  if (current.type === 'ask') {
    const body = String(data.body || '').trim();
    if (!body || !asking) return;
    const from_name = role === 'business' ? profile.business_name : (profile.display_name || 'A customer');
    const { error } = await sb.from('enquiries').insert({ from_id: user.id, from_name, to_id: asking.owner_id, listing_id: asking.id, listing_name: asking.name, body });
    $('#modal').close();
    if (error) toast('Could not send your question.'); else { toast('Question sent'); loadEnquiries(); }
    return;
  }

  pushUndo();
  const before = undoStack[undoStack.length - 1];
  const err = commit(current.type, current.id, data);
  if (err) { undoStack.pop(); db = normalize(JSON.parse(before)); toast(err); return; }

  // Product photo: upload, then attach to the product just saved.
  if (current.type === 'product') {
    const file = e.target.elements.photoFile && e.target.elements.photoFile.files[0];
    if (file) {
      toast('Uploading photo…');
      const url = await uploadPhoto(file);
      if (url) {
        const list = db.inventory;
        const target = current.id ? list.find(r => r.id === current.id) : list[list.length - 1];
        if (target) target.photo = url;
      }
    }
  }
  const wasEdit = !!current.id;
  save(); $('#modal').close(); show(); toast(wasEdit ? 'Changes saved' : 'Record added');
  if (current.type === 'product' || current.type === 'sale') syncListings();
});

document.addEventListener('submit', async e => {
  if (e.target.id !== 'profile-form') return;
  e.preventDefault();
  const name = e.target.elements.pname.value.trim(), phone = e.target.elements.pphone.value.trim();
  if (!name) return;
  const row = { user_id: user.id, role, phone, updated_at: new Date().toISOString() };
  if (role === 'business') row.business_name = name; else { row.display_name = name; row.business_name = 'Customer'; }
  const { error } = await sb.from('business_profiles').upsert(row);
  if (error) { toast('Could not save your details.'); return; }
  profile = { ...profile, ...row };
  toast('Details saved');
  if (role === 'business') syncListings();
});

if ('serviceWorker' in navigator && location.protocol.startsWith('http')) {
  navigator.serviceWorker.register('sw.js').catch(() => {});
}

/* ================= Login and sign-up ================= */
let signupMode = false;
function loginScreen(message) {
  document.body.classList.add('logged-out');
  content.innerHTML = `<div class="panel" style="max-width:400px;margin:30px auto">
    <div class="panel-head"><h2>${signupMode ? 'Create your FlowCore account' : 'Log in to FlowCore'}</h2></div>
    <form id="auth-form" style="display:grid;gap:12px">
      ${signupMode ? `<div class="role-pick"><label><input type="radio" name="role" value="business" checked><span>I am a business</span></label><label><input type="radio" name="role" value="customer"><span>I am a customer</span></label></div>
      <input class="auth-input" name="name" placeholder="Business name or your name" maxlength="60" required>
      <input class="auth-input" name="phone" placeholder="Phone number, e.g. 0244000000" inputmode="tel" maxlength="20">` : ''}
      <input class="auth-input" name="email" type="email" placeholder="Email" autocomplete="email" required>
      <input class="auth-input" name="password" type="password" placeholder="Password (6+ characters)" autocomplete="${signupMode ? 'new-password' : 'current-password'}" minlength="6" required>
      <button class="btn primary" type="submit">${signupMode ? 'Create account' : 'Log in'}</button>
      <button class="btn secondary" type="button" id="switch-mode">${signupMode ? 'I already have an account' : 'Create a new account'}</button>
      <p id="auth-msg" style="margin:0;font-size:13px">${esc(message || '')}</p>
    </form>
    <p style="margin:14px 0 0;font-size:11px;color:var(--muted);text-align:center">Produced by ${OWNER}</p></div>`;
}

document.addEventListener('click', e => {
  if (e.target.id === 'switch-mode') { signupMode = !signupMode; loginScreen(); }
});

document.addEventListener('submit', async e => {
  if (e.target.id !== 'auth-form') return;
  e.preventDefault();
  const msg = $('#auth-msg');
  if (!sb) { msg.textContent = bootError || 'Cloud connection is not ready.'; return; }
  const el = e.target.elements;
  const email = el.email.value.trim(), password = el.password.value;
  msg.textContent = 'Please wait…';
  try {
    if (signupMode) {
      const chosen = (new FormData(e.target)).get('role') === 'customer' ? 'customer' : 'business';
      const { data, error } = await sb.auth.signUp({ email, password, options: { data: { role: chosen, name: el.name.value.trim(), phone: el.phone.value.trim() } } });
      if (error) { msg.textContent = error.message; return; }
      msg.textContent = data.session ? '' : 'Account created. Check your email and tap the confirmation link, then log in.';
    } else {
      const { error } = await sb.auth.signInWithPassword({ email, password });
      if (error) msg.textContent = error.message;
    }
  } catch (err) {
    msg.textContent = 'Network problem. Check your connection and try again.';
  }
});

async function start(session) {
  if (!session) {
    user = null; role = 'business'; page = 'dashboard';
    undoStack.length = 0; redoStack.length = 0;
    $('#logout').hidden = true;
    setStatus('Logged out');
    loginScreen();
    return;
  }
  if (user && user.id === session.user.id) return;
  user = session.user;
  await loadProfile();
  page = role === 'customer' ? 'market' : 'dashboard';
  if (role === 'business') db = await load();
  undoStack.length = 0; redoStack.length = 0;
  document.body.classList.remove('logged-out');
  document.body.classList.toggle('is-customer', role === 'customer');
  $('#logout').hidden = false;
  setStatus(role === 'business' ? 'Saved to the cloud' : 'Customer');
  show();
  loadListings(); loadEnquiries();
  if (role === 'business') syncListings();
}

if (!sb) {
  loginScreen(bootError || 'The Supabase library did not load. Check your internet and refresh.');
} else {
  loginScreen('Loading…');
  sb.auth.onAuthStateChange((event, session) => { setTimeout(() => start(session), 0); });
  sb.auth.getSession().then(({ data }) => start(data.session))
    .catch(() => loginScreen('Could not reach the cloud. Check your connection and refresh.'));
}
