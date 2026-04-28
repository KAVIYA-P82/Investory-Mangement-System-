// src/routes/warehouse.js
const express = require('express');
const router = express.Router();
const { db } = require('../store');

// Dashboard - real-time stock levels
router.get('/dashboard', (req, res) => {
  const lowStock = db.products.filter(p => p.currentStock <= p.reorderLevel);
  res.json({
    totalProducts: db.products.length,
    totalSuppliers: db.suppliers.length,
    pendingPOs: db.purchaseOrders.filter(p => p.status === 'PENDING').length,
    lowStockAlerts: lowStock,
    recentMovements: db.stockMovements.slice(-10).reverse(),
    warehouses: db.warehouses
  });
});

// Audit trail (immutable)
router.get('/audit', (req, res) => {
  res.json(db.stockMovements.slice().reverse());
});

module.exports = router;