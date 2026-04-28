// src/routes/products.js
const express = require('express');
const router = express.Router();
const { db, uuidv4 } = require('../store');

// GET all products
router.get('/', (req, res) => res.json(db.products));

// GET single product
router.get('/:sku', (req, res) => {
  const p = db.products.find(p => p.sku === req.params.sku);
  if (!p) return res.status(404).json({ error: 'Product SKU not recognized' });
  res.json(p);
});

// POST create product
router.post('/', (req, res) => {
  const { sku, name, category, unit, reorderLevel, supplierId } = req.body;
  if (db.products.find(p => p.sku === sku))
    return res.status(400).json({ error: 'SKU already exists' });
  const product = { sku, name, category, unit, reorderLevel: reorderLevel || 0, currentStock: 0, supplierId };
  db.products.push(product);
  res.status(201).json(product);
});

// PATCH update stock
router.patch('/:sku/stock', (req, res) => {
  const p = db.products.find(p => p.sku === req.params.sku);
  if (!p) return res.status(404).json({ error: 'Product SKU not recognized' });
  const { quantity, type, reason, staffId } = req.body;
  
  // Validate movement type
  const validTypes = ['RECEIPT','SALE','ADJUSTMENT','RETURN','WRITE_OFF','TRANSFER'];
  if (!validTypes.includes(type)) return res.status(400).json({ error: 'Invalid movement type' });
  
  // Check approval for ADJUSTMENT and WRITE_OFF
  const requiresApproval = ['ADJUSTMENT','WRITE_OFF'];
  if (requiresApproval.includes(type) && !req.body.approved)
    return res.status(403).json({ error: 'Insufficient privileges', message: 'Requires manager approval' });

  const oldStock = p.currentStock;
  if (['SALE','WRITE_OFF'].includes(type)) p.currentStock -= quantity;
  else if (type === 'ADJUSTMENT') p.currentStock += quantity; // can be +/-
  else p.currentStock += quantity;

  if (p.currentStock < 0) {
    p.currentStock = oldStock;
    return res.status(400).json({ error: 'Negative stock after adjustment' });
  }

  // Log movement
  const movement = {
    movementId: uuidv4(), sku: p.sku, type, quantity,
    reason: reason || '', staffId: staffId || 'SYSTEM', timestamp: new Date().toISOString()
  };
  db.stockMovements.push(movement);

  res.json({ product: p, movement, lowStock: p.currentStock <= p.reorderLevel });
});

// GET stock history
router.get('/:sku/history', (req, res) => {
  const history = db.stockMovements.filter(m => m.sku === req.params.sku);
  res.json(history);
});

module.exports = router;