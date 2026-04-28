// src/app.js
const express = require('express');
const path = require('path');
const app = express();

app.use(express.json());
app.use(express.static(path.join(__dirname, '../public')));

// Routes
app.use('/api/products', require('./routes/products'));
app.use('/api/purchase-orders', require('./routes/purchaseOrders'));
app.use('/api/suppliers', require('./routes/suppliers'));
app.use('/api/warehouse', require('./routes/warehouse'));

// Serve frontend
app.get('/', (req, res) => res.sendFile(path.join(__dirname, '../public/index.html')));

// 404 handler
app.use((req, res) => res.status(404).json({ error: 'Route not found' }));

const PORT = process.env.PORT || 3000;
app.listen(PORT, () => {
  console.log(`\n✅ IMS Server running at http://localhost:${PORT}`);
  console.log(`📦 API Endpoints:`);
  console.log(`   GET  /api/warehouse/dashboard`);
  console.log(`   GET  /api/products`);
  console.log(`   GET  /api/warehouse/audit`);
  console.log(`   POST /api/purchase-orders\n`);
});