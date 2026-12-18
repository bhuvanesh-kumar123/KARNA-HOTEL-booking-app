# KARNA HOTEL — Deployment Guide

This guide covers a production deployment of the backend API and the React frontend.
The stack is intentionally portable: any Node.js host can run the API and any static
host can serve the built frontend.

## 1. Prerequisites

| Requirement | Version |
| --- | --- |
| Node.js | 18 LTS or newer |
| npm | 9+ |
| MySQL / MariaDB | 8.0 / 10.4+ (XAMPP's MariaDB works locally) |
| Razorpay account | Optional, for online payments |
| Cloudinary account | Optional, for image hosting |

## 2. Database — MySQL / MariaDB

1. Provision a MySQL 8 or MariaDB 10.4+ server (locally this is XAMPP's MariaDB on
   `127.0.0.1:3306`).
2. Create a database user with access to the app database. The database itself is created
   automatically on first boot if the configured user has `CREATE` permission.
3. Set the connection values on the backend host:
   ```env
   DB_HOST=127.0.0.1
   DB_PORT=3306
   DB_USER=karna
   DB_PASSWORD=<strong-password>
   DB_NAME=karna_hotel_db
   ```
   **Do not leave these blank in production** — the API refuses to boot when it cannot
   connect.
4. The schema (14 tables, indexes and enums) is created automatically by
   `ensureSchema()` from `backend/config/schema.js`.
5. Verify the connection from the backend folder:
   ```bash
   npm run db:check
   ```
   It prints the connected host, server version, database name, latency and table row counts.

## 3. Backend deployment (Render / Railway / Fly.io / VPS)

The backend lives in `backend/` and is a standard Express app.

### Build & start commands

```bash
npm install --omit=dev
npm start          # node server.js
```

### Required environment variables

| Variable | Required | Notes |
| --- | --- | --- |
| `NODE_ENV` | Yes | Set to `production`. |
| `PORT` | Host-defined | Most hosts inject this automatically. |
| `DB_HOST` | Yes | MySQL/MariaDB host (`127.0.0.1` for a local server). |
| `DB_PORT` | No | Default `3306`. |
| `DB_USER` | Yes | Database user. |
| `DB_PASSWORD` | Yes | Database password (empty for a default local XAMPP root). |
| `DB_NAME` | Yes | Database name, e.g. `karna_hotel_db`. |
| `JWT_SECRET` | Yes | Long random string (32+ bytes). Never reuse the dev default. |
| `JWT_EXPIRES_IN` | No | Default `7d`. |
| `CLIENT_URL` | Yes | Comma-separated list of allowed frontend origins, e.g. `https://karnahotel.com,https://www.karnahotel.com`. |
| `RAZORPAY_KEY_ID` / `RAZORPAY_KEY_SECRET` | No | Online payments. When unset only COD is offered. |
| `RAZORPAY_CURRENCY` | No | Default `INR`. |
| `CLOUDINARY_CLOUD_NAME` / `CLOUDINARY_API_KEY` / `CLOUDINARY_API_SECRET` | No | When unset, uploads are stored in `backend/uploads` and served from `/uploads`. |
| `SMTP_HOST` / `SMTP_PORT` / `SMTP_USER` / `SMTP_PASS` / `EMAIL_FROM` | No | Password-reset emails. Without SMTP, the reset link is logged to the server console (development only). |
| `SEED_ADMIN_EMAIL` / `SEED_ADMIN_PASSWORD` | No | Used by `npm run seed`. Change the default demo password before going live. |

> **Uploads on ephemeral hosts:** local uploads are lost on redeploy. Use Cloudinary in
> production, or mount a persistent disk at `backend/uploads`.

### Seeding

```bash
npm run seed            # create demo catalogue, accounts, coupons and sample orders
npm run seed:destroy    # wipe all data
```

In development (`NODE_ENV !== production`) the server auto-seeds when the database is
empty. Production never auto-seeds — run `npm run seed` manually if you want the demo
catalogue.

### Health check

`GET /api/health` returns `{ success: true, data: { env } }`. Point your host's health
check at this endpoint.

### Reverse proxy notes

- The app sets `trust proxy` to `1`; keep one proxy hop in front of it for correct
  rate-limiting and IP handling.
- Terminate TLS at the proxy/host. The app does not serve HTTPS itself.
- Set `CLIENT_URL` exactly (scheme + host) or browser CORS requests will fail.

## 4. Frontend deployment (Vercel / Netlify / Cloudflare Pages / Nginx)

The frontend lives in `frontend/` and builds to `frontend/dist`.

```bash
npm install
npm run build
```

### Environment variable

| Variable | Example | Notes |
| --- | --- | --- |
| `VITE_API_URL` | `https://api.karnahotel.com/api` | Full URL to the API **including** `/api`. Leave blank to use the same-origin `/api` proxy. |

### SPA routing

All routes are client-side. Configure a rewrite/fallback to `index.html`:

- **Vercel:** automatic for Vite projects.
- **Netlify:** add `_redirects` with `/* /index.html 200`.
- **Nginx:**
  ```nginx
  location / {
    try_files $uri $uri/ /index.html;
  }
  ```

### Same-origin alternative (recommended)

Serve the frontend and proxy `/api` + `/uploads` to the backend from the same domain.
This avoids CORS entirely:

```nginx
server {
  listen 443 ssl;
  server_name karnahotel.com;

  root /var/www/karna/frontend/dist;
  index index.html;

  location / {
    try_files $uri $uri/ /index.html;
  }

  location /api/ {
    proxy_pass http://127.0.0.1:5000;
    proxy_set_header Host $host;
    proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
    proxy_set_header X-Forwarded-Proto $scheme;
  }

  location /uploads/ {
    proxy_pass http://127.0.0.1:5000;
  }
}
```

With this setup, leave `VITE_API_URL` unset when building — the app calls `/api`.

## 5. Razorpay setup

1. Create an account and generate **test** keys first.
2. Set `RAZORPAY_KEY_ID` and `RAZORPAY_KEY_SECRET` on the backend.
3. Payments are verified server-side using the HMAC signature from Razorpay. An order is
   only marked paid after successful verification — never trust the browser callback alone.
4. For production, generate live keys and set them on the backend. The frontend loads the
   Razorpay checkout script from `checkout.razorpay.com`.

If keys are missing, `POST /api/payments/create-order` returns `503` and the UI falls back
to cash on delivery.

## 6. Security checklist

- [ ] `JWT_SECRET` is long, random and secret.
- [ ] `DB_USER` / `DB_PASSWORD` use a dedicated account with access only to `karna_hotel_db`.
- [ ] The database server is not exposed publicly; access is restricted to the backend host.
- [ ] `NODE_ENV=production`.
- [ ] `CLIENT_URL` contains only trusted origins.
- [ ] Demo/admin passwords changed; `SEED_ADMIN_PASSWORD` not committed.
- [ ] HTTPS enforced at the proxy/host.
- [ ] Database backups enabled.
- [ ] Email/SMTP credentials scoped to a sending-only key.
- [ ] Razorpay webhook/signature verification enabled (built in for checkout verification).
- [ ] Rate limits reviewed (`backend/middleware/rateLimit.js`).
- [ ] Upload storage persistent (Cloudinary or mounted disk).

## 7. Post-deploy verification

```bash
curl https://api.example.com/api/health
curl https://api.example.com/api/products?limit=3
curl https://api.example.com/api/settings
```

Then in the browser:

1. Register/login as a customer.
2. Add an item to the cart and place a COD order.
3. Open **My Orders → Track order** and confirm the timeline.
4. Sign in as admin and update the order status from **Admin → Orders**.
5. Open **Kitchen board** as kitchen staff and advance the order.
6. Create a coupon and apply it at checkout.
7. Submit a reservation and approve it from **Admin → Reservations**.

## 8. Monitoring & maintenance

- Logs: the API uses `morgan` in development. Use your host's log drain in production.
- Errors: all errors return a JSON envelope; wire your host's alerting to 5xx responses.
- Backups: schedule `mysqldump` (or your host's managed MySQL backups).
- Dependencies: run `npm audit` and upgrade regularly.
- Rotate `JWT_SECRET` to invalidate all sessions if a token is compromised.
