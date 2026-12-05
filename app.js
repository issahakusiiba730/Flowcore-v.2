'use strict';

/* ================= Cloud connection ================= */
// Paste your own project URL and publishable key between the quotes.
const SUPABASE_URL = 'https://pzgbwpubcgjeizrzbeae.supabase.co';
const SUPABASE_KEY = '
sb_publishable_cXoVwZhAeMncubYskuuerQ_nyCUrxDE';

let sb = null;
let user = null;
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

const initial = () => ({
  sales: [], expenses: [], customers: [],
  inventory: [{ id: 1, name: 'Sample product', sku: 'SKU-001', qty: 12, price: 45 }]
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
  save(); show(); toast('Undone');
}
function redo() {
  if (!redoStack.length) return;
  undoStack.push(snap());
  db = normalize(JSON.parse(redoStack.pop()));
  save(); show(); toast('Redone');
}

// Cloud load: reads this user's own row.
async function load() {
  try {
    const { data, error } = await sb.from('flowcore_data').select('data').eq('user_id', user.id).maybeSingle();
    if (error) throw error;
    if (data) return normalize(data.data);
    // First login: bring over any data saved earlier on this phone.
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
  if (!sb || !user) return;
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
    .map(p => `<tr><td><strong>${esc(p.name)}</strong></td><td>${esc(p.sku || '—')}</td><td>${esc(p.qty)}</td><td>${money(p.price)}</td><td><span class="tag" style="${p.qty < LOW_STOCK ? 'background:#fff1ed;color:#d25a43' : ''}">${p.qty < LOW_STOCK ? 'Low stock' : 'In stock'}</span></td>${actions('product', p.id)}</tr>`);
  content.innerHTML = heading('Inventory', 'Keep track of products and stock.', 'product') +
    `<div class="cards">${stat('Products', db.inventory.length, 'Items in catalogue', '▤')}${stat('Units in stock', units(), 'Across all products', '▦')}${stat('Stock value', money(value), 'Based on selling price', '◈')}</div>` +
    table(['Product', 'SKU', 'Quantity', 'Unit price', 'Status', ''], rows);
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

const PAGES = { dashboard, sales: salesPage, expenses: expensesPage, inventory: inventoryPage, customers: customersPage, messages: messagesPage, reports: reportsPage, subscription: subscriptionPage };

function show() {
  $('#crumb').textContent = page[0].toUpperCase() + page.slice(1);
  document.querySelectorAll('[data-page]').forEach(b => b.classList.toggle('active', b.dataset.page === page));
  (PAGES[page] || dashboard)();
  updateUndoButtons();
}/* ================= Forms (add / edit) ================= */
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
        f('price', 'Unit price (GHS)', 'number', r.price ?? 0)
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
    rec = { name: text('name'), sku: text('sku'), qty: Math.max(0, Math.floor(Number(d.qty) || 0)), price: Math.max(0, Number(d.price) || 0) };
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

/* ================= Messages (business to business) ================= */
let messages = [];
let profile = { business_name: 'My Business' };
let msgChannel = null;
const timeAgo = iso => {
  const s = Math.max(1, Math.round((Date.now() - new Date(iso).getTime()) / 1000));
  if (s < 60) return 'just now';
  if (s < 3600) return Math.floor(s / 60) + ' min ago';
  if (s < 86400) return Math.floor(s / 3600) + ' h ago';
  return new Date(iso).toLocaleDateString('en-GH', { day: 'numeric', month: 'short' });
};

async function loadProfile() {
  try {
    const { data } = await sb.from('business_profiles').select('business_name').eq('user_id', user.id).maybeSingle();
    if (data) profile = data;
    else await sb.from('business_profiles').upsert({ user_id: user.id, business_name: profile.business_name });
  } catch (e) { /* messaging tables may not exist yet */ }
}
async function loadMessages() {
  try {
    const { data, error } = await sb.from('business_messages').select('*').order('created_at', { ascending: false }).limit(60);
    if (error) throw error;
    messages = data || [];
  } catch (e) { messages = null; }
  if (page === 'messages') messagesPage();
}
function listenMessages() {
  if (msgChannel || !sb) return;
  try {
    msgChannel = sb.channel('business-messages')
      .on('postgres_changes', { event: '*', schema: 'public', table: 'business_messages' }, () => loadMessages())
      .subscribe();
  } catch (e) { /* live updates are optional */ }
}

function messagesPage() {
  const list = messages === null
    ? '<div class="empty">Messaging is not set up yet. Run the messaging setup in Supabase, then refresh.</div>'
    : messages.length
      ? messages.map(m => `<div class="msg${m.sender_id === user.id ? ' mine' : ''}"><b>${esc(m.sender_name)}</b><p>${esc(m.body)}</p><small>${timeAgo(m.created_at)}${m.sender_id === user.id ? ` · <button class="link danger" data-act="delmsg" data-id="${m.id}">Delete</button>` : ''}</small></div>`).join('')
      : '<div class="empty">No messages yet. Ask other businesses a question, like who has a product in stock.</div>';
  content.innerHTML = heading('Messages', 'Ask other businesses on FlowCore, for example who has a product in stock.') +
    `<div class="panel" style="margin-bottom:14px"><div class="panel-head"><h2>Your business name</h2><small>Shown to others in chat</small></div>
      <form id="name-form" class="msg-box" style="margin:0"><input name="bname" value="${esc(profile.business_name)}" maxlength="60" aria-label="Business name" required><button class="btn secondary" type="submit">Save name</button></form></div>
    <form id="msg-form" class="msg-box"><input name="body" placeholder="Ask a question, e.g. Who has Calipo in stock?" maxlength="500" autocomplete="off" required><button class="btn primary" type="submit">Send</button></form>
    <div class="msg-list">${list}</div>`;
}

function subscriptionPage() {
  content.innerHTML = heading('Subscription', 'Plans for your business on FlowCore.') +
    `<div class="panel plan"><div class="panel-head"><h2>FlowCore Starter</h2><small>Current plan</small></div>
      <div class="price">Free</div>
      <ul><li>Sales, stock, customers and expenses</li><li>Cloud saving with your private login</li><li>Undo and redo</li><li>Business-to-business messages</li></ul></div>
    <div class="note-box"><strong>MTN Mobile Money payments are coming.</strong> Taking payments needs a payment provider that supports Ghana mobile money, a registered business account, and a secure server step, so it is not switched on yet. Nothing here will charge you.</div>`;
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

/* ================= Events ================= */
const drawer = $('#drawer'), overlay = $('#overlay'), menuBtn = $('#menu-btn');
function openMenu() { drawer.classList.add('open'); overlay.classList.add('show'); menuBtn.setAttribute('aria-expanded', 'true'); }
function closeMenu() { drawer.classList.remove('open'); overlay.classList.remove('show'); menuBtn.setAttribute('aria-expanded', 'false'); }
menuBtn.addEventListener('click', () => (drawer.classList.contains('open') ? closeMenu() : openMenu()));
overlay.addEventListener('click', closeMenu);
$('#menu-close').addEventListener('click', closeMenu);
$('#undo').addEventListener('click', undo);
$('#redo').addEventListener('click', redo);

document.addEventListener('click', async e => {
  const nav = e.target.closest('[data-page]');
  if (nav) {
    page = nav.dataset.page; query = ''; closeMenu(); show(); window.scrollTo(0, 0);
    if (page === 'messages') loadMessages();
    return;
  }

  const btn = e.target.closest('[data-act]');
  if (btn) {
    const { act, type } = btn.dataset, id = Number(btn.dataset.id) || null;
    if (act === 'add') openForm(type);
    else if (act === 'edit') openForm(type, id);
    else if (act === 'del') remove(type, id);
    else if (act === 'export') exportBackup();
    else if (act === 'import') $('#import-file').click();
    else if (act === 'delmsg') {
      if (!confirm('Delete this message?')) return;
      const { error } = await sb.from('business_messages').delete().eq('id', id);
      if (error) toast('Could not delete the message.'); else loadMessages();
    }
    return;
  }
  if (e.target.closest('[data-close]')) $('#modal').close();
});

content.addEventListener('input', e => {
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

$('#modal-form').addEventListener('submit', e => {
  e.preventDefault();
  pushUndo();
  const before = undoStack[undoStack.length - 1];
  const err = commit(current.type, current.id, Object.fromEntries(new FormData(e.target)));
  if (err) { undoStack.pop(); db = normalize(JSON.parse(before)); toast(err); return; }
  const wasEdit = !!current.id;
  save(); $('#modal').close(); show(); toast(wasEdit ? 'Changes saved' : 'Record added');
});

// Messages and business name forms.
document.addEventListener('submit', async e => {
  if (e.target.id === 'msg-form') {
    e.preventDefault();
    const input = e.target.elements.body, body = input.value.trim();
    if (!body) return;
    input.value = '';
    const { error } = await sb.from('business_messages').insert({ sender_id: user.id, sender_name: profile.business_name, body });
    if (error) { toast('Could not send. Messaging may not be set up yet.'); input.value = body; }
    else loadMessages();
  } else if (e.target.id === 'name-form') {
    e.preventDefault();
    const name = e.target.elements.bname.value.trim();
    if (!name) return;
    const { error } = await sb.from('business_profiles').upsert({ user_id: user.id, business_name: name, updated_at: new Date().toISOString() });
    if (error) toast('Could not save the name.');
    else { profile.business_name = name; toast('Business name saved'); }
  }
});

if ('serviceWorker' in navigator && location.protocol.startsWith('http')) {
  navigator.serviceWorker.register('sw.js').catch(() => {});
}
/* ================= Login ================= */
function loginScreen(message) {
  document.body.classList.add('logged-out');
  closeMenu();
  content.innerHTML = `<div class="panel" style="max-width:380px;margin:40px auto">
    <div class="panel-head"><h2>Log in to FlowCore</h2></div>
    <form id="auth-form" style="display:grid;gap:12px;padding:4px 0 0">
      <input name="email" type="email" placeholder="Email" autocomplete="email" required style="padding:11px;border:1px solid #dfe5ed;border-radius:10px;font-size:14px">
      <input name="password" type="password" placeholder="Password (6+ characters)" autocomplete="current-password" minlength="6" required style="padding:11px;border:1px solid #dfe5ed;border-radius:10px;font-size:14px">
      <button class="btn primary" type="submit" data-mode="login">Log in</button>
      <button class="btn secondary" type="submit" data-mode="signup">Create account</button>
      <p id="auth-msg" style="margin:0;font-size:13px">${esc(message || '')}</p>
    </form>
    <p style="margin:14px 0 0;font-size:11px;color:var(--muted);text-align:center">Produced by ${OWNER}</p></div>`;
}

document.addEventListener('submit', async e => {
  if (e.target.id !== 'auth-form') return;
  e.preventDefault();
  const msg = $('#auth-msg');
  if (!sb) { msg.textContent = bootError || 'Cloud connection is not ready.'; return; }
  const mode = e.submitter ? e.submitter.dataset.mode : 'login';
  const email = e.target.elements.email.value.trim();
  const password = e.target.elements.password.value;
  msg.textContent = 'Please wait…';
  try {
    if (mode === 'signup') {
      const { data, error } = await sb.auth.signUp({ email, password });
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

$('#logout').addEventListener('click', async () => { closeMenu(); if (sb) await sb.auth.signOut(); });

async function start(session) {
  if (!session) {
    user = null;
    undoStack.length = 0; redoStack.length = 0;
    setStatus('Logged out');
    loginScreen();
    return;
  }
  if (user && user.id === session.user.id) return;
  user = session.user;
  document.body.classList.remove('logged-out');
  db = await load();
  undoStack.length = 0; redoStack.length = 0;
  setStatus('Saved to the cloud');
  show();
  loadProfile().then(() => { loadMessages(); listenMessages(); });
}

if (!sb) {
  loginScreen(bootError || 'The Supabase library did not load. Check your internet and refresh.');
} else {
  loginScreen('Loading…');
  sb.auth.onAuthStateChange((event, session) => { setTimeout(() => start(session), 0); });
  sb.auth.getSession().then(({ data }) => start(data.session))
    .catch(() => loginScreen('Could not reach the cloud. Check your connection and refresh.'));
}
