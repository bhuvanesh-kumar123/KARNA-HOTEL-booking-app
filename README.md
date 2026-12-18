# KARNA HOTEL

A complete, production-oriented restaurant platform for **KARNA HOTEL** — an Indian
restaurant serving slow-cooked biryanis, curries and breakfast classics. The project
contains a customer storefront, a kitchen display system, an admin back office, a REST API,
and an automated test suite.

**Design language:** premium maroon, charcoal, gold and cream; Playfair Display headings
with Inter body text; fully responsive from 360 px phones to wide desktops.

---

## Feature overview

### Customer experience
- Home page with hero, bestsellers, chef specials, offers and testimonials
- Searchable/filterable menu with veg/non-veg, category, price and sort controls
- Food detail pages with gallery, ratings, reviews and related dishes
- Persistent server-side cart with quantity controls and coupon support
- Checkout with saved/manual delivery addresses and live server-validated totals
- Razorpay online payments (verified server-side) or cash on delivery
- Order confirmation receipt and live order tracking with a status timeline
- My Orders, reorder, cancellation while `placed`/`confirmed`
- Table reservations with live slot availability
- Offers, featured reviews, FAQ, privacy, terms, contact and notifications
- Profile, password change and address book
- Forgot/reset password flow (SMTP or console fallback)

### Kitchen
- Real-time-style kitchen board (polls every 15 seconds)
- Columns for new, confirmed, preparing and ready orders
- Item lists with veg indicators, special instructions and elapsed-time badges
- One-tap status progression: confirm → preparing → ready

### Admin
- Dashboard with revenue, orders, customers, AOV, charts and attention widgets
- Order management with filters, full detail view, timeline and status updates
- Food item CRUD with image upload (local or Cloudinary), pricing and stock
- Category CRUD with ordering and visibility
- Customer directory with order counts, spend and account blocking
- Payment ledger with provider/status breakdowns
- Coupon CRUD with percentage/flat discounts, limits and expiry
- Reservation approval, table assignment and completion
- Review moderation (approve/reject/delete)
- Inventory levels, thresholds and one-click restock
- Reports with 30-day/monthly charts, status/payment breakdowns and CSV export
- Staff management with role-based permissions
- Restaurant settings: identity, contact, address, hours, tax, delivery fees and socials
- Contact message inbox with read state and reply links

### Platform
- JWT authentication with four roles: `customer`, `kitchen_staff`, `admin`, `super_admin`
- Passwords hashed with bcrypt (cost 12)
- Server-authoritative pricing — clients cannot submit prices or totals
- Coupon validation (usage limits, per-user limits, expiry, minimum order)
- Stock verification and decrement on order; restock on cancellation
- Rate limiting, Helmet, CORS allow-list, parameterised SQL, input validation
- Centralised error envelope and request logging
- Responsive layouts, accessible focus styles, image fallbacks, skeleton/spinner states

---

## Tech stack

| Layer | Technology |
| --- | --- |
| Frontend | React 18, Vite 5, React Router 6, Tailwind CSS 3, Recharts, Axios, lucide-react, react-hot-toast |
| Backend | Node.js 18+, Express 4, MySQL data layer, JWT, bcryptjs, express-validator |
| Database | MySQL 8 / MariaDB 10.4+ (XAMPP locally); schema auto-created |
| Payments | Razorpay (optional) + cash on delivery |
| Uploads | Cloudinary (optional) or local disk |
| Email | Nodemailer SMTP (optional; console fallback in dev) |
| Tests | Jest + Supertest (API), Vitest + Testing Library (frontend) |

---

## Project structure

```text
karna hotel/
├── backend/
│   ├── config/            # env, MySQL schema + pool, cloudinary
│   ├── controllers/       # request handlers
│   ├── lib/               # MySQL data layer (Mongoose-style API)
│   ├── middleware/        # auth, validation, errors, upload, rate limits
│   ├── models/            # model definitions (User, Product, Order, ...)
│   ├── routes/            # REST route definitions
│   ├── seed/              # demo catalogue, accounts and sample data
│   ├── services/          # cart, pricing, orders, notifications, email
│   ├── tests/             # Jest + Supertest integration tests
│   ├── utils/             # ApiError, async handler, helpers
│   ├── validators/        # express-validator schemas
│   ├── app.js             # Express app
│   └── server.js          # DB connect + listen
├── frontend/
│   ├── src/
│   │   ├── components/    # shared UI + admin primitives
│   │   ├── context/       # Auth and Cart providers
│   │   ├── layouts/       # customer, auth, admin shells
│   │   ├── pages/         # customer, admin and kitchen pages
│   │   ├── services/      # Axios client
│   │   ├── test/          # Vitest setup + tests
│   │   └── utils/         # formatting and status helpers
│   └── vite.config.js
├── docs/
│   ├── ARCHITECTURE.md
│   ├── DATABASE.md
│   ├── API.md
│   └── DEPLOYMENT.md
├── instructions.txt
└── README.md
```

---

## Quick start

### 1. Backend

```bash
cd backend
npm install
cp .env.example .env     # Windows: copy .env.example .env
npm run dev
```

- The API runs at **http://localhost:5000**.
- Start **MySQL/MariaDB** first (in XAMPP, click **Start** next to MySQL).
- The `karna_hotel_db` database and its 14 tables are created automatically on first boot,
  and the demo catalogue is seeded when the database is empty. No manual SQL import needed.

### 2. Frontend

```bash
cd frontend
npm install
npm run dev
```

- The storefront runs at **http://localhost:5173**.
- Vite proxies `/api` and `/uploads` to `http://localhost:5000`, so no CORS setup is needed.

### 3. Open the app

- Storefront: <http://localhost:5173>
- Admin: <http://localhost:5173/admin>
- Kitchen: <http://localhost:5173/kitchen>

---

## Demo accounts

| Role | Email | Password |
| --- | --- | --- |
| Super admin | `admin@karnahotel.com` | `Admin@12345` |
| Kitchen staff | `kitchen@karnahotel.com` | `Kitchen@12345` |
| Customer | `customer@example.com` | `Customer@12345` |

> Change these before deploying. They are produced by `backend/seed/seed.js` and can be
> overridden with `SEED_ADMIN_EMAIL` / `SEED_ADMIN_PASSWORD` for the admin account.

---

## Environment variables

### Backend (`backend/.env`)

| Variable | Default | Purpose |
| --- | --- | --- |
| `NODE_ENV` | `development` | Set `production` on live servers. |
| `PORT` | `5000` | API port. |
| `CLIENT_URL` | `http://localhost:5173` | Allowed CORS origin(s), comma-separated. |
| `DB_HOST` | `127.0.0.1` | MySQL/MariaDB host. |
| `DB_PORT` | `3306` | MySQL/MariaDB port. |
| `DB_USER` | `root` | Database user. |
| `DB_PASSWORD` | *(empty)* | Database password (XAMPP's default root has none). |
| `DB_NAME` | `karna_hotel_db` | Database name; created automatically if missing. |
| `JWT_SECRET` | dev fallback | **Set a strong secret in production.** |
| `JWT_EXPIRES_IN` | `7d` | Token lifetime. |
| `RAZORPAY_KEY_ID` / `RAZORPAY_KEY_SECRET` | *(empty)* | Enable online payments. |
| `RAZORPAY_CURRENCY` | `INR` | Currency code. |
| `CLOUDINARY_*` | *(empty)* | Enable Cloudinary uploads. Empty = local `uploads/`. |
| `SMTP_*` / `EMAIL_FROM` | *(empty)* | Password-reset email delivery. |
| `SEED_ADMIN_EMAIL` / `SEED_ADMIN_PASSWORD` | demo values | Seeded super-admin credentials. |

### Frontend (`frontend/.env`)

| Variable | Default | Purpose |
| --- | --- | --- |
| `VITE_API_URL` | `/api` | API base URL. Leave unset when using the Vite proxy or same-origin deployment. |

---

## Database setup (XAMPP / MySQL)

The backend talks to MySQL/MariaDB through `mysql2` and a small data layer
(`backend/lib/mysqlOdm.js`) that keeps the original model API and JSON response shapes.
By default it uses XAMPP's MariaDB:

| Setting | Default |
| --- | --- |
| Host | `127.0.0.1` |
| Port | `3306` |
| User | `root` |
| Password | *(empty)* |
| Database | `karna_hotel_db` |

1. **Start MySQL in XAMPP** (Control Panel → MySQL → Start).
2. **Configure the connection** in `backend/.env` (the defaults already match XAMPP):
   ```env
   DB_HOST=127.0.0.1
   DB_PORT=3306
   DB_USER=root
   DB_PASSWORD=
   DB_NAME=karna_hotel_db
   ```
3. **Create the database and tables** — handled automatically when the API starts. To verify
   the connection and schema without starting the API:
   ```bash
   cd backend
   npm run db:check
   ```
   Expected output includes the MariaDB version and a row count for each of the 14 tables.
4. **Seed demo data** (also runs automatically on first boot in development):
   ```bash
   npm run seed
   ```
5. **Inspect the data** with phpMyAdmin (`http://localhost/phpmyadmin`) or the MySQL CLI:
   ```bash
   C:\xampp\mysql\bin\mysql.exe -u root karna_hotel_db -e "SHOW TABLES;"
   ```

`npm run seed:destroy` wipes all rows while keeping the schema. Set `SEED_ON_START=false`
to skip the development auto-seed.

> IDs are stored as 24-character hex strings, matching the previous MongoDB `ObjectId`
> format, so existing URLs, JWTs and validators keep working.

---

## Scripts

### Backend

```bash
npm run dev         # nodemon server
npm start           # production server
npm run seed        # seed demo data
npm run seed:destroy# wipe database
npm run db:check    # verify the MySQL/MariaDB connection and schema
npm test            # Jest + Supertest (uses karna_hotel_test)
```

### Frontend

```bash
npm run dev         # Vite dev server
npm run build       # production build to dist/
npm run preview     # preview production build
npm test            # Vitest + Testing Library
```

---

## API documentation

The full endpoint contract, payloads and access rules are in
[`docs/API.md`](docs/API.md). Architecture and data model notes live in
[`docs/ARCHITECTURE.md`](docs/ARCHITECTURE.md) and [`docs/DATABASE.md`](docs/DATABASE.md).

Health check: `GET /api/health`.

---

## Testing

```bash
# Backend — 19 integration tests covering auth, catalog, cart, pricing,
# coupons, orders, cancellation, admin analytics, RBAC, reservations,
# reviews and contact.
cd backend && npm test

# Frontend — formatting helpers and status badge rendering.
cd frontend && npm test
```

Tests use a separate `karna_hotel_test` database on the local MySQL/MariaDB server, which is
truncated between tests, so your development data is never touched.

---

## Deployment

See [`docs/DEPLOYMENT.md`](docs/DEPLOYMENT.md) for step-by-step guidance covering
MySQL/MariaDB setup, backend hosting, frontend static hosting, SPA rewrites, Razorpay keys,
Cloudinary uploads, security checklist and post-deploy verification.

Short version:

```bash
# Backend
cd backend && npm install --omit=dev && npm start

# Frontend
cd frontend && npm install && npm run build   # deploy frontend/dist
```

Set `NODE_ENV=production`, real `DB_*` connection values, a strong `JWT_SECRET`, and
`CLIENT_URL` on the backend. Set `VITE_API_URL` (or serve same-origin) on the frontend.

---

## Security notes

- All money values are recomputed on the server from the database; client totals are ignored.
- Online payments are only marked paid after server-side Razorpay signature verification.
- JWT is stored in `localStorage`; the cart itself is persisted in MySQL, not local storage.
- Role checks are enforced on every admin/kitchen route, not just hidden in the UI.
- Inputs are validated with `express-validator` and model-level checks.
- Helmet, CORS allow-listing, parameterised SQL queries and rate limiting are enabled.
- Passwords are hashed with bcrypt and never returned by the API.

---

## License

Built for KARNA HOTEL. All brand names, menu copy and imagery are for demonstration.
Replace Unsplash image URLs and demo credentials before a public launch.
