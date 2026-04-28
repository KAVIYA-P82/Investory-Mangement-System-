// server.js — StockPilot Inventory Management Backend
// Run: node server.js  (requires: npm install express cors)

const express = require('express');
const cors = require('cors');
const path = require('path');
const app = express();

app.use(cors());
app.use(express.json());
app.use(express.static(path.join(__dirname))); // serve index.html

// ─── IN-MEMORY STORE (replace with SQLite/MongoDB for production) ─────────────
let db = {
  products: [],
  suppliers: [],
  movements: [],
  orders: [],
  audit: []
};
let nextPoNum = 1001;

function uid() { return Math.random().toString(36).slice(2, 9); }
function now() { return Date.now(); }
function addAudit(type, text, color = '#5a6070') {
  db.audit.unshift({ id: uid(), type, text, color, ts: now(), user: 'admin' });
}

// ─── SEED ─────────────────────────────────────────────────────────────────────
db.suppliers.push(
  { id: 's1', name: 'TechSource India Pvt Ltd', contact: 'Rajesh Kumar', email: 'rajesh@techsource.in', phone: '+91 98765 43210' },
  { id: 's2', name: 'Global Parts Co.', contact: 'Priya Sharma', email: 'priya@globalparts.com', phone: '+91 87654 32109' }
);
db.products.push(
  { id: 'p1', sku: 'EL-001', name: 'USB-C Cable 2m', category: 'Electronics', supplierId: 's1', cost: 149, stock: 250, reorder: 50 },
  { id: 'p2', sku: 'EL-002', name: 'Wireless Mouse', category: 'Electronics', supplierId: 's1', cost: 599, stock: 12, reorder: 20 },
  { id: 'p3', sku: 'EL-003', name: 'HDMI Adapter', category: 'Electronics', supplierId: 's2', cost: 399, stock: 0, reorder: 15 }
);
addAudit('SYSTEM', 'Server started with seed data', '#00e5a0');

// ─── PRODUCTS ─────────────────────────────────────────────────────────────────
app.get('/api/products', (req, res) => res.json(db.products));

app.post('/api/products', (req, res) => {
  const { sku, name, category, supplierId, cost, stock, reorder } = req.body;
  if (!sku || !name) return res.status(400).json({ error: 'SKU and name required' });
  const p = { id: uid(), sku, name, category, supplierId, cost: +cost, stock: +stock, reorder: +reorder };
  db.products.push(p);
  if (p.stock > 0) db.movements.unshift({ id: uid(), productId: p.id, type: 'IN', qty: p.stock, stockAfter: p.stock, ref: 'OPENING', note: 'Opening stock', ts: now() });
  addAudit('PRODUCT', `Added product: ${name} (${sku})`, '#00e5a0');
  res.json(p);
});

app.put('/api/products/:id', (req, res) => {
  const p = db.products.find(x => x.id === req.params.id);
  if (!p) return res.status(404).json({ error: 'Not found' });
  Object.assign(p, req.body);
  addAudit('PRODUCT', `Updated product: ${p.name}`, '#00e5a0');
  res.json(p);
});

app.delete('/api/products/:id', (req, res) => {
  const idx = db.products.findIndex(x => x.id === req.params.id);
  if (idx === -1) return res.status(404).json({ error: 'Not found' });
  const [p] = db.products.splice(idx, 1);
  addAudit('PRODUCT', `Deleted product: ${p.name}`, '#ff3b5c');
  res.json({ ok: true });
});

// ─── SUPPLIERS ────────────────────────────────────────────────────────────────
app.get('/api/suppliers', (req, res) => res.json(db.suppliers));

app.post('/api/suppliers', (req, res) => {
  const { name, contact, email, phone } = req.body;
  if (!name) return res.status(400).json({ error: 'Name required' });
  const s = { id: uid(), name, contact, email, phone };
  db.suppliers.push(s);
  addAudit('SUPPLIER', `Added supplier: ${name}`, '#00e5a0');
  res.json(s);
});

app.delete('/api/suppliers/:id', (req, res) => {
  const idx = db.suppliers.findIndex(x => x.id === req.params.id);
  if (idx === -1) return res.status(404).json({ error: 'Not found' });
  const [s] = db.suppliers.splice(idx, 1);
  addAudit('SUPPLIER', `Deleted supplier: ${s.name}`, '#ff3b5c');
  res.json({ ok: true });
});

// ─── STOCK MOVEMENTS ──────────────────────────────────────────────────────────
app.get('/api/movements', (req, res) => res.json(db.movements));

app.post('/api/movements', (req, res) => {
  const { productId, type, qty, ref, note } = req.body;
  const p = db.products.find(x => x.id === productId);
  if (!p) return res.status(404).json({ error: 'Product not found' });
  if (!qty || qty < 1) return res.status(400).json({ error: 'Invalid quantity' });

  let newStock = p.stock;
  if (['OUT', 'DAMAGE'].includes(type)) {
    if (qty > p.stock) return res.status(400).json({ error: 'Insufficient stock' });
    newStock = p.stock - qty;
  } else {
    newStock = p.stock + qty;
  }

  p.stock = newStock;
  const mv = { id: uid(), productId, type, qty: +qty, stockAfter: newStock, ref, note, ts: now() };
  db.movements.unshift(mv);
  addAudit('MOVEMENT', `${type}: ${p.name} qty ${qty} → stock now ${newStock}`, ['IN','RETURN'].includes(type) ? '#00e5a0' : '#ff6b35');

  if (newStock <= p.reorder) {
    addAudit('ALERT', `⚠ REORDER: ${p.name} stock ${newStock} below threshold ${p.reorder}`, '#f5c518');
  }

  res.json(mv);
});

// ─── PURCHASE ORDERS ──────────────────────────────────────────────────────────
app.get('/api/orders', (req, res) => res.json(db.orders));

app.post('/api/orders', (req, res) => {
  const { supplierId, productId, qty, expected } = req.body;
  const p = db.products.find(x => x.id === productId);
  const s = db.suppliers.find(x => x.id === supplierId);
  if (!p || !s) return res.status(404).json({ error: 'Product or supplier not found' });
  const poNum = 'PO-' + (nextPoNum++);
  const order = { id: uid(), poNum, supplierId, productId, qty: +qty, unitCost: p.cost, orderDate: new Date().toISOString().slice(0,10), expected, status: 'PENDING' };
  db.orders.unshift(order);
  addAudit('PURCHASE_ORDER', `PO created: ${poNum} — ${p.name} ×${qty}`, '#ff6b35');
  res.json(order);
});

app.patch('/api/orders/:id/receive', (req, res) => {
  const o = db.orders.find(x => x.id === req.params.id);
  if (!o) return res.status(404).json({ error: 'Not found' });
  o.status = 'RECEIVED';
  const p = db.products.find(x => x.id === o.productId);
  const prev = p.stock;
  p.stock += o.qty;
  db.movements.unshift({ id: uid(), productId: o.productId, type: 'IN', qty: o.qty, stockAfter: p.stock, ref: o.poNum, note: 'PO received', ts: now() });
  addAudit('PURCHASE_ORDER', `PO received: ${o.poNum} — ${p.name} stock ${prev}→${p.stock}`, '#00e5a0');
  res.json(o);
});

app.patch('/api/orders/:id/cancel', (req, res) => {
  const o = db.orders.find(x => x.id === req.params.id);
  if (!o) return res.status(404).json({ error: 'Not found' });
  o.status = 'CANCELLED';
  addAudit('PURCHASE_ORDER', `PO cancelled: ${o.poNum}`, '#ff3b5c');
  res.json(o);
});

// ─── AUDIT ────────────────────────────────────────────────────────────────────
app.get('/api/audit', (req, res) => res.json(db.audit));

// ─── ALERTS ───────────────────────────────────────────────────────────────────
app.get('/api/alerts', (req, res) => {
  res.json(db.products.filter(p => p.stock <= p.reorder));
});

// ─── START ────────────────────────────────────────────────────────────────────
const PORT = 3000;
app.listen(PORT, () => {
  console.log(`\n  StockPilot running at http://localhost:${PORT}\n`);
});