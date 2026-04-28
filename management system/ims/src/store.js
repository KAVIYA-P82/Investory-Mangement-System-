// src/store.js - In-memory database
const { v4: uuidv4 } = require('uuid');

const db = {
  products: [
    { sku: 'SKU001', name: 'Laptop', category: 'Electronics', unit: 'piece', reorderLevel: 10, currentStock: 25, supplierId: 'SUP001' },
    { sku: 'SKU002', name: 'Office Chair', category: 'Furniture', unit: 'piece', reorderLevel: 5, currentStock: 3, supplierId: 'SUP002' },
    { sku: 'SKU003', name: 'A4 Paper Ream', category: 'Stationery', unit: 'ream', reorderLevel: 50, currentStock: 120, supplierId: 'SUP001' },
  ],
  suppliers: [
    { supplierId: 'SUP001', name: 'TechSupplies Co', contact: 'John Doe', email: 'john@techsupplies.com', leadTimeDays: 3, products: ['SKU001','SKU003'] },
    { supplierId: 'SUP002', name: 'FurniturePlus', contact: 'Jane Smith', email: 'jane@furnitureplus.com', leadTimeDays: 7, products: ['SKU002'] },
  ],
  purchaseOrders: [],
  goodsReceived: [],
  stockMovements: [],
  warehouses: [
    { warehouseId: 'WH001', name: 'Main Warehouse', location: 'Building A', products: ['SKU001','SKU002','SKU003'], zones: ['Zone-A','Zone-B'] }
  ]
};

module.exports = { db, uuidv4 };