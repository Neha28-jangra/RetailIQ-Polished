# RetailIQ – Smart Retail Inventory System

React dashboard + Node.js/Express REST API + MySQL.

## Folder layout
```
backend/   app.js (Express app) · server.js (starts it) · config/db.js
           routes/ products, inventory, sales, reorder, dashboard, analytics,
                   alerts, notifications, reference (category/suppliers/stores), health
           tests/api.test.js · .env.example
frontend/  React + Vite (src/config.js holds the API URL) · .env.example
database/  one .sql file per table + zz_performance_indexes.sql
```

## Run it
1. **Database:** create `retail_inventory_db`, import the table files in this order:
   category, suppliers, stores, products, inventory, sales, promotions, purchase_orders, notifications.
   Then run `zz_performance_indexes.sql` once.
2. **Backend:** `cd backend` → copy `.env.example` to `.env` and fill in your MySQL details →
   `npm install` → `npm start` (or `npm run dev`). API: http://localhost:5000
3. **Frontend:** `cd frontend` → `npm install` → `npm run dev`. App: http://localhost:5173
   (If the API is elsewhere, copy `.env.example` to `.env` and set `VITE_API_URL`.)
4. **Tests:** `cd backend && npm test` (needs the database loaded and `.env` set).

## What changed in this version
- Removed duplicate route definitions (analytics, reorder, inventory, POST sales) that hid the working versions.
- Split the 1,958-line `server.js` into modules; added JSON 404 and error handlers.
- Database credentials no longer shipped; `.env.example` added, `.env` ignored.
- Added indexes for the sales demand queries; deterministic tie-break for "top product".
- Frontend: one API base URL (`VITE_API_URL`), removed duplicate page headings, consistent icon set (lucide-react),
  row hover and focus styles, Smart Reorder chart now ranks items by shortfall.
- Added 6 automated API tests (all pass).

## Known limitations / next steps
Login and roles, purchase-order screen, edit/delete screens, pagination, and moving alert generation
out of `GET /api/alerts` into a refresh job are not done yet.
