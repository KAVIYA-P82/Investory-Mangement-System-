# UC-012 Inventory Management System

## Setup & Run

```bash
cd ims
npm install
npm run dev      # development (auto-reload)
# or
npm start        # production
```

Open: http://localhost:3000

## Folder Structure

```
ims/
├── src/
│   ├── app.js              # Express server entry point
│   ├── store.js            # In-memory database
│   └── routes/
│       ├── products.js     # Stock update, SKU lookup, history
│       ├── purchaseOrders.js # PO create/approve/GRN receive
│       ├── suppliers.js    # Supplier management
│       └── warehouse.js    # Dashboard, audit trail
├── public/
│   └── index.html          # Full frontend dashboard
└── package.json
```

## API Reference

| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | /api/warehouse/dashboard | Real-time dashboard |
| GET | /api/warehouse/audit | Immutable audit trail |
| GET | /api/products | All products |
| POST | /api/products | Add product |
| PATCH | /api/products/:sku/stock | Record stock movement |
| GET | /api/products/:sku/history | SKU movement history |
| GET | /api/purchase-orders | All POs |
| POST | /api/purchase-orders | Create PO |
| PATCH | /api/purchase-orders/:poId/approve | Approve PO |
| POST | /api/purchase-orders/:poId/receive | Receive GRN |
| GET | /api/suppliers | All suppliers |
| POST | /api/suppliers | Add supplier |

## Exception Flows Implemented

- E1: SKU not found → 404 with message
- E2: Negative stock → 400 block
- E3: Duplicate GRN → 400 block
- E4: Unapproved ADJUSTMENT/WRITE_OFF → 403 Insufficient privileges