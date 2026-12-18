# KARNA HOTEL — System Architecture

## 1. Overview

KARNA HOTEL is a production-oriented, full-stack Indian restaurant platform. It ships a
customer-facing storefront, a secured admin panel, and a dedicated kitchen dashboard, all
backed by a REST API and MySQL/MariaDB.

```
┌──────────────────────────────────────────────────────────────────┐
│                          CLIENT (SPA)                            │
│  React 18 + Vite + Tailwind CSS + React Router + Axios           │
│  ┌──────────────┐  ┌──────────────┐  ┌────────────────────────┐  │
│  │  Storefront  │  │ Admin Panel  │  │  Kitchen Dashboard     │  │
│  │  (public +   │  │ (super_admin │  │  (kitchen_staff)       │  │
│  │   customer)  │  │  /admin)     │  │                        │  │
│  └──────────────┘  └──────────────┘  └────────────────────────┘  │
│  Context API: AuthContext, CartContext                          │
│  Services: axios instance w/ JWT interceptor                     │
└───────────────────────────┬──────────────────────────────────────┘
                            │ HTTPS / JSON (Bearer JWT)
┌───────────────────────────▼──────────────────────────────────────┐
│                       EXPRESS REST API                           │
│  helmet · cors · rate-limit · validation · SQL parameterisation   │
│  ┌──────────┐ ┌──────────┐ ┌────────────┐ ┌───────────────────┐  │
│  │ Routes   │→│Controllers│→│ Services   │→│  MySQL data layer │  │
│  └──────────┘ └──────────┘ └────────────┘ └───────────────────┘  │
│  Middleware: protect, authorize(roles), errorHandler             │
│  Integrations: Cloudinary, Razorpay, Nodemailer                   │
└───────────────────────────┬──────────────────────────────────────┘
                            │
┌───────────────────────────▼──────────────────────────────────────┐
│                     MySQL / MariaDB (XAMPP)                      │
│  users, addresses, categories, products, carts, orders,          │
│  payments, coupons, reviews, reservations, inventory,            │
│  notifications, restaurant_settings, contact_messages             │
└──────────────────────────────────────────────────────────────────┘
```

## 2. Design Principles

- **API-first**: every piece of business data is read/written through the REST API. The
  frontend never treats `localStorage` as a database; it only stores the JWT and a thin,
  server-validated cart cache.
- **Server-side truth for money**: item prices, discounts, tax and delivery are recomputed
  on the backend at cart/order time. Client totals are display-only.
- **Least privilege**: role-based access control (`customer`, `kitchen_staff`, `admin`,
  `super_admin`) enforced by middleware on every protected route, plus ownership checks.
- **Fail closed on payments**: an order is only marked paid after a server-side Razorpay
  signature verification (or an explicit COD flow).
- **Layered backend**: routes → validators → controllers → services → models. Controllers
  stay thin; business rules live in services.

## 3. Authentication & Authorization

1. Customer registers → password hashed with bcrypt (12 rounds) → JWT (7d) issued.
2. Client stores JWT and sends `Authorization: Bearer <token>` via Axios interceptor.
3. `protect` middleware verifies the JWT and loads the user; `authorize('admin', ...)`
   gates role-specific routes.
4. Password reset uses a random token, stored **hashed** in MySQL with a 15-minute expiry,
   delivered by email (console transport in dev).
5. Admin/staff accounts are created by a super admin (role escalation is impossible through
   public registration).

## 4. Order Lifecycle

```
placed ─► confirmed ─► preparing ─► ready ─► out_for_delivery ─► delivered
   └──────────────────────────► cancelled ◄──────────────────────────┘
```

- Kitchen staff move `confirmed → preparing → ready`.
- Admin/dispatch move `ready → out_for_delivery → delivered`.
- Customers may cancel while status ∈ {placed, confirmed}.
- Every transition is appended to `order.statusHistory` and emits a notification.
- Order tracking polls `GET /api/orders/:id/track` every 15s (simple, robust); the API shape
  is WebSocket-ready.

## 5. Payments

| Method | Flow |
| --- | --- |
| Razorpay (UPI/card/netbanking) | `POST /api/payments/create-order` → Razorpay order id → client checkout → `POST /api/payments/verify` verifies HMAC signature server-side → order marked paid |
| Cash on Delivery | `POST /api/payments/cod` marks payment `pending` with method `cod`; collected on delivery |

A `Payment` document is written for every attempt. Orders are never marked paid from the
client alone.

## 6. Real-time / Tracking

Order status is exposed via polling (`/orders/:id/track`) and notification records. The
tracking page polls and renders a status timeline. This avoids a mandatory socket server
while keeping the API contract compatible with a future WebSocket/SSE layer.

## 7. File / Image Handling

- Admin uploads go through `multer` (5 MB limit, image MIME allow-list).
- If Cloudinary credentials are present, images are streamed to Cloudinary; otherwise files
  are stored under `backend/uploads` and served statically (dev fallback).
- Seed data uses remote food photography URLs.

## 8. Security Controls

| Control | Implementation |
| --- | --- |
| Password hashing | bcrypt (12 rounds) |
| Auth | JWT (HS256), 7-day expiry |
| RBAC | `authorize()` middleware + ownership checks |
| Input validation | express-validator per route |
| SQL injection | parameterised `mysql2` queries (no string interpolation of user input) |
| Headers | `helmet` |
| Rate limiting | `express-rate-limit` (global + auth-specific) |
| CORS | allow-list from `CLIENT_URL` |
| Errors | centralized handler; stack hidden in production |
| Uploads | MIME + size validation |
| Secrets | `.env` only, never committed |
| Payments | server-side HMAC verification |

## 9. Deployment Topology

- **Frontend**: static build (`vite build`) on Netlify/Vercel/Nginx.
- **Backend**: Node process (PM2/Docker) behind Nginx with HTTPS.
- **Database**: MySQL 8 / MariaDB 10.4+ (XAMPP locally) with a dedicated app user; the
  schema is created automatically on first start.
- **Media**: Cloudinary.
- **Email**: SMTP provider via Nodemailer.
- **Config**: all secrets via environment variables.

## 10. Development Phases

1. Architecture + database design (this document set).
2. Backend foundation: config, models, auth, security middleware.
3. Catalog + cart + orders + payments + reservations + reviews APIs.
4. Admin, kitchen, analytics APIs and seed data.
5. Customer frontend (all pages, premium theme).
6. Admin + kitchen frontends.
7. Automated tests (API + component), hardening, documentation.
