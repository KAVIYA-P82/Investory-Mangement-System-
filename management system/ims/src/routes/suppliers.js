// src/routes/suppliers.js
const express = require('express');
const router = express.Router();
const { db } = require('../store');

router.get('/', (req, res) => res.json(db.suppliers));

router.post('/', (req, res) => {
  const { supplierId, name, contact, email, leadTimeDays } = req.body;
  if (db.suppliers.find(s => s.supplierId === supplierId))
    return res.status(400).json({ error: 'Supplier already exists' });
  const supplier = { supplierId, name, contact, email, leadTimeDays: leadTimeDays || 7, products: [] };
  db.suppliers.push(supplier);
  res.status(201).json(supplier);
});

module.exports = router;