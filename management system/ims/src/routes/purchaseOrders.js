// src/routes/purchaseOrders.js
const express = require('express');
const router = express.Router();
const { db, uuidv4 } = require('../store');

// GET all POs
router.get('/', (req, res) => res.json(db.purchaseOrders));

// POST create PO
router.post('/', (req, res) => {
  const { supplierId, items } = req.body;
  const supplier = db.suppliers.find(s => s.supplierId === supplierId);
  if (!supplier) return res.status(404).json({ error: 'Supplier not found' });

  const po = {
    poId: 'PO-' + Date.now(), supplierId, items,
    status: 'PENDING', createdDate: new Date().toISOString(), approvedDate: null
  };
  db.purchaseOrders.push(po);
  res.status(201).json(po);
});

// PATCH approve PO
router.patch('/:poId/approve', (req, res) => {
  const po = db.purchaseOrders.find(p => p.poId === req.params.poId);
  if (!po) return res.status(404).json({ error: 'PO not found' });
  if (po.status !== 'PENDING') return res.status(400).json({ error: 'PO already processed' });
  po.status = 'APPROVED';
  po.approvedDate = new Date().toISOString();
  res.json(po);
});

// POST receive goods (GRN)
router.post('/:poId/receive', (req, res) => {
  const po = db.purchaseOrders.find(p => p.poId === req.params.poId);
  if (!po) return res.status(404).json({ error: 'PO not found' });

  // Check duplicate GRN
  const existing = db.goodsReceived.find(g => g.poId === req.params.poId);
  if (existing) return res.status(400).json({ error: 'GRN already recorded for this PO' });

  const { receivedItems, staffId } = req.body;
  const discrepancies = [];

  receivedItems.forEach(item => {
    const poItem = po.items.find(i => i.sku === item.sku);
    const product = db.products.find(p => p.sku === item.sku);

    if (!product) { discrepancies.push({ sku: item.sku, issue: 'Product not in catalog' }); return; }

    if (poItem && item.quantity !== poItem.quantity)
      discrepancies.push({ sku: item.sku, issue: 'Quantity mismatch', expected: poItem.quantity, received: item.quantity });

    // Update stock
    product.currentStock += item.quantity;
    db.stockMovements.push({
      movementId: uuidv4(), sku: item.sku, type: 'RECEIPT',
      quantity: item.quantity, reason: `GRN for ${req.params.poId}`,
      staffId: staffId || 'SYSTEM', timestamp: new Date().toISOString()
    });
  });

  const grn = {
    grnId: 'GRN-' + Date.now(), poId: req.params.poId,
    receivedItems, receivedDate: new Date().toISOString(),
    staffId: staffId || 'SYSTEM', discrepancies
  };
  db.goodsReceived.push(grn);
  po.status = 'RECEIVED';
  res.status(201).json(grn);
});

module.exports = router;