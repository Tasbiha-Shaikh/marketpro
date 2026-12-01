# MarketPro — Full-Stack Multi-Vendor E-Commerce Marketplace

A modern, responsive, security-hardened full-stack multi-vendor e-commerce platform built with **Next.js 14**, **Tailwind CSS**, **Node.js / Express**, **MongoDB**, and **Supabase Storage**.

## Features
- **18 Marketplace Departments & Mega Menu**: Interactive 18-category icon strip, expandable Mega Menu with sub-categories, live search autocomplete, and multi-facet sidebar filters.
- **Flash Deals & Hero Slider**: Multi-slide hero carousel and Flash Deals showcase with live countdown timer.
- **Multi-Vendor Cart & Split Checkout**: Slide-over cart drawer with coupon validation (`WELCOME15`, `SAVE25`), free shipping threshold ($50+), and automatic vendor sub-order splitting with server-side stock deduction and commission calculation.
- **Complete Protected Admin Portal (`/admin`)**:
  - **Sales & Overview**: Live GMV, commissions, department revenue breakdown, top-selling products, commission rate settings, and promo coupons CRUD.
  - **Products & Stock**: Full catalog management (create/edit/delete), inline `+`/`-` stock controls, low/out-of-stock filters, Flash Deal toggle, and **Supabase Storage Bucket** image upload.
  - **Orders**: Master orders & split vendor sub-orders with live status updates and CSV formula-safe export.
  - **Reviews & Queries**: Review moderation (delete reviews) and customer support queries management (`new` → `replied` → `archived`).
  - **Vendors & Users**: Vendor approval/suspension, wallet balances, registered user list, and newsletter subscribers.
- **Vendor Seller Center**: Role-gated store inventory, sub-order fulfillment, Supabase image upload, and wallet payout requests.
- **Security Hardening**: Helmet security headers, strict CORS allowlist, express-rate-limit (including brute-force auth limiter), recursive NoSQL operator & prototype pollution sanitization, server-side price/stock validation, CSV injection neutralization, safe URL protocol checks, and strict JWT RBAC (`customer` / `vendor` / `admin`).

## Environment Configuration

### 1. Backend (`backend/.env`)
Paste your MongoDB URL (`MONGO_URI`) and Supabase Storage Bucket keys in `backend/.env` (see `backend/.env.example`):
```env
PORT=5000
NODE_ENV=development
CLIENT_URL=http://localhost:3000
MONGO_URI=mongodb+srv://<user>:<password>@cluster.mongodb.net/marketpro?retryWrites=true&w=majority
JWT_SECRET=<your-secret>
SUPABASE_URL=https://<your-project>.supabase.co
SUPABASE_SERVICE_ROLE_KEY=<your-service-role-key>
SUPABASE_BUCKET=product-images
```
> When `MONGO_URI` is empty in development, the server automatically uses an in-memory fallback store. Once you add your MongoDB URL and restart, MongoDB connects and auto-seeds if empty.

### 2. Frontend (`frontend/.env.local`)
See `frontend/.env.example`:
```env
NEXT_PUBLIC_API_URL=http://localhost:5000/api
NEXT_PUBLIC_SUPABASE_URL=https://<your-project>.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=<your-anon-key>
NEXT_PUBLIC_SUPABASE_BUCKET=product-images
```

## Getting Started
```bash
# Terminal 1 (Backend)
cd backend
npm install
npm run dev

# Terminal 2 (Frontend)
cd frontend
npm install
npm run dev
```

## Demo Credentials
- **Admin**: `admin@marketpro.com` / `admin123`
- **Vendor**: `vendor@marketpro.com` / `vendor123`
- **Customer**: `alex@marketpro.com` / `password123`
