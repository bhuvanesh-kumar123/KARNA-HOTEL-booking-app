# KARNA HOTEL — Database Design

Database: **MySQL 8 / MariaDB 10.4+** (XAMPP ships MariaDB). The schema is defined in
`backend/config/schema.js` and created automatically on first boot (`ensureSchema()`), so no
manual SQL import is required.

Key conventions:

- **IDs** — every table's primary key is `id CHAR(24)` holding a 24-character hex string. This
  matches the previous MongoDB `ObjectId` format, so JWT payloads, URL parameters and
  `express-validator`'s `isMongoId()` checks keep working unchanged.
- **Timestamps** — every table has `created_at DATETIME(3)` and `updated_at DATETIME(3)`.
- **camelCase API** — columns use `snake_case`, while the data layer (`backend/lib/mysqlOdm.js`)
  maps them to the original camelCase field names (`createdAt`, `isVeg`, `orderNumber`, …) so
  API responses are identical to before.
- **Embedded data** — arrays/objects that were embedded documents (cart items, order lines,
  status history, gallery, tags, address, opening hours, social links) are stored in `JSON`
  columns and returned as arrays/objects.
- **Money** — stored as `DECIMAL(10,2)` rupees and rounded to 2 decimals at the service layer.
- **Foreign keys** — references are `CHAR(24)` columns indexed for lookups; referential
  integrity is enforced by the application layer (matching the previous behaviour).

## Tables

### users
| Column | Type | Notes |
| --- | --- | --- |
| id | CHAR(24) | primary key |
| name | VARCHAR(60) | required, 2–60 |
| email | VARCHAR(191) | required, unique |
| phone | VARCHAR(10) | required, 10-digit |
| password | VARCHAR(255) | required, bcrypt hash, hidden from API |
| role | ENUM | customer \| kitchen_staff \| admin \| super_admin |
| is_active | TINYINT(1) | default 1 |
| avatar | VARCHAR(600) | URL |
| reset_password_token | VARCHAR(128) | hashed, hidden |
| reset_password_expires | DATETIME(3) | hidden |
| last_login_at | DATETIME(3) | |
| indexes | `uq_users_email` unique, `idx_users_role` | |

### addresses
| Column | Type | Notes |
| --- | --- | --- |
| id | CHAR(24) | primary key |
| user_id | CHAR(24) → users | indexed |
| label | VARCHAR(30) | Home / Work |
| line1, line2, city, state, pincode | VARCHAR | required |
| landmark | VARCHAR(120) | |
| is_default | TINYINT(1) | |

### categories
| Column | Type | Notes |
| --- | --- | --- |
| id | CHAR(24) | primary key |
| name | VARCHAR(60) | required |
| slug | VARCHAR(80) | unique, indexed |
| type | ENUM | veg \| non_veg \| both |
| description, image | VARCHAR | |
| sort_order | INT | |
| is_active | TINYINT(1) | |
| indexes | `uq_categories_slug` unique, `idx_categories_sort` | |

### products
| Column | Type | Notes |
| --- | --- | --- |
| id | CHAR(24) | primary key |
| name | VARCHAR(100) | required |
| slug | VARCHAR(120) | unique, indexed |
| description | VARCHAR(1000) | required |
| price | DECIMAL(10,2) | required, ≥ 0 |
| discount_price | DECIMAL(10,2) | nullable, < price |
| image | VARCHAR(600) | URL |
| gallery | JSON | array of strings |
| is_veg | TINYINT(1) | required |
| category_id | CHAR(24) → categories | indexed |
| is_available | TINYINT(1) | default 1 |
| preparation_time | INT | minutes |
| is_bestseller | TINYINT(1) | |
| stock | INT | ≥ 0 |
| rating_average | DECIMAL(3,1) | 0–5 |
| rating_count | INT | |
| tags | JSON | array of strings |
| calories | INT | nullable |
| indexes | `uq_products_slug` unique, `idx_products_category`, `idx_products_veg_avail`, `idx_products_bestseller`, `idx_products_price`, `idx_products_name` | |

> Text search (`Product.find({ $text: { $search } })`) is implemented as a case-insensitive
> `LIKE` across `name` and `description`.

### carts
| Column | Type | Notes |
| --- | --- | --- |
| id | CHAR(24) | primary key |
| user_id | CHAR(24) → users | unique, indexed |
| items | JSON | `[{ product, quantity }]`, quantity 1–99 |
| coupon_id | CHAR(24) → coupons | nullable |
| expires_at | DATETIME(3) | 30-day lifetime |
| indexes | `uq_carts_user` unique | |

### orders
| Column | Type | Notes |
| --- | --- | --- |
| id | CHAR(24) | primary key |
| order_number | VARCHAR(40) | unique, e.g. `KH-20261210-069846` |
| user_id | CHAR(24) → users | indexed |
| items | JSON | product, name, price, image, quantity, isVeg |
| subtotal, tax, delivery_fee, discount, total | DECIMAL(10,2) | server-computed |
| coupon_code | VARCHAR(30) | |
| status | ENUM | placed, confirmed, preparing, ready, out_for_delivery, delivered, cancelled |
| payment_method | ENUM | razorpay \| cod |
| payment_status | ENUM | pending, paid, failed, refunded |
| shipping_address | JSON | address snapshot |
| contact_name, contact_phone | VARCHAR | |
| special_instructions | VARCHAR(500) | |
| status_history | JSON | `[{ status, note, changedBy, at }]` |
| estimated_delivery | DATETIME(3) | |
| delivered_at, cancelled_at | DATETIME(3) | |
| cancel_reason | VARCHAR(500) | |
| indexes | `uq_orders_number` unique, `idx_orders_user_created`, `idx_orders_status`, `idx_orders_payment_status`, `idx_orders_created` | |

### payments
| Column | Type | Notes |
| --- | --- | --- |
| id | CHAR(24) | primary key |
| order_id | CHAR(24) → orders | indexed |
| user_id | CHAR(24) → users | indexed |
| provider | ENUM | razorpay \| cod |
| amount | DECIMAL(10,2) | server-side order total |
| currency | VARCHAR(3) | default INR |
| status | ENUM | created, pending, paid, failed, refunded |
| method | VARCHAR(40) | upi/card/netbanking/cod |
| razorpay_order_id, razorpay_payment_id, razorpay_signature | VARCHAR | |
| failure_reason | VARCHAR(500) | |
| paid_at, refunded_at | DATETIME(3) | |
| refund_amount | DECIMAL(10,2) | |
| indexes | `idx_payments_order`, `idx_payments_user`, `idx_payments_status`, `idx_payments_rzp_order`, `idx_payments_rzp_payment` | |

### coupons
| Column | Type | Notes |
| --- | --- | --- |
| id | CHAR(24) | primary key |
| code | VARCHAR(20) | unique, uppercase |
| description | VARCHAR(200) | |
| type | ENUM | percentage \| flat |
| value | DECIMAL(10,2) | % or ₹ |
| min_order | DECIMAL(10,2) | |
| max_discount | DECIMAL(10,2) | cap for percentage |
| starts_at, expires_at | DATETIME(3) | |
| usage_limit | INT | 0 = unlimited |
| used_count | INT | |
| per_user_limit | INT | |
| is_active | TINYINT(1) | |
| indexes | `uq_coupons_code` unique | |

### reviews
| Column | Type | Notes |
| --- | --- | --- |
| id | CHAR(24) | primary key |
| user_id | CHAR(24) → users | |
| product_id | CHAR(24) → products | indexed |
| order_id | CHAR(24) → orders | nullable (verified purchase) |
| rating | TINYINT | 1–5 |
| title, comment | VARCHAR | |
| status | ENUM | pending, approved, rejected |
| indexes | `uq_reviews_user_product` unique, `idx_reviews_product`, `idx_reviews_status` | one review per product per user |

### reservations
| Column | Type | Notes |
| --- | --- | --- |
| id | CHAR(24) | primary key |
| user_id | CHAR(24) → users | nullable (guests allowed) |
| name, email, phone | VARCHAR | required |
| date | CHAR(10) | `YYYY-MM-DD` |
| time | CHAR(5) | `HH:mm` |
| guests | INT | 1–30 |
| status | ENUM | pending, confirmed, rejected, completed, cancelled |
| table_number | VARCHAR(20) | assigned by admin |
| notes | VARCHAR(500) | |
| indexes | `idx_reservations_slot` (date,time,status), `idx_reservations_user` | availability lookup |

### inventory
| Column | Type | Notes |
| --- | --- | --- |
| id | CHAR(24) | primary key |
| product_id | CHAR(24) → products | unique |
| quantity | INT | current stock |
| low_stock_threshold | INT | default 10 |
| unit | VARCHAR(30) | plates / kg |
| last_restocked_at | DATETIME(3) | |
| indexes | `uq_inventory_product` unique | |

### notifications
| Column | Type | Notes |
| --- | --- | --- |
| id | CHAR(24) | primary key |
| user_id | CHAR(24) → users | indexed |
| title, message | VARCHAR | |
| type | ENUM | order, payment, reservation, system, offer |
| is_read | TINYINT(1) | default 0 |
| link | VARCHAR(255) | |
| indexes | `idx_notifications_user_created`, `idx_notifications_read` | |

### restaurant_settings (singleton)
| Column | Type | Notes |
| --- | --- | --- |
| id | CHAR(24) | primary key |
| name, tagline, description | VARCHAR/TEXT | |
| phone, email | VARCHAR | |
| address | JSON | line1, line2, city, state, pincode |
| opening_hours | JSON | `[{ day, open, close }]` |
| tax_rate | DECIMAL(5,2) | percent |
| delivery_fee | DECIMAL(10,2) | ₹ |
| free_delivery_above | DECIMAL(10,2) | ₹ |
| min_order | DECIMAL(10,2) | ₹ |
| is_open | TINYINT(1) | |
| map_url | VARCHAR(600) | Google Maps |
| social | JSON | instagram, facebook, x |

### contact_messages
| Column | Type | Notes |
| --- | --- | --- |
| id | CHAR(24) | primary key |
| name, email | VARCHAR | required |
| phone | VARCHAR(20) | |
| subject | VARCHAR(120) | required |
| message | TEXT | required |
| is_read | TINYINT(1) | default 0 |
| indexes | `idx_contact_read` | |

## Relationships

```
User 1─* Address
User 1─1 Cart 1─* Product (via items)
User 1─* Order 1─* OrderItem(snapshot) ; Order 1─1 Payment
Category 1─* Product 1─* Review
User 1─* Review, Reservation, Notification
Product 1─1 Inventory
Coupon 1─* Order (reference by code at time of order)
```

## Invariants

- `total = subtotal + tax + deliveryFee − discount` (recomputed server-side).
- `discountPrice < price` when present.
- A cart item references an available product; quantity capped at stock.
- Payment `amount` must equal the persisted order `total`.
- Only one review per user per product.
- Reservation conflict = same date + time + table where status ∈ {pending, confirmed}.

## Migrating / inspecting

```bash
cd backend
npm run db:check   # connect, create tables if needed, print row counts
npm run seed       # load the demo catalogue, accounts and sample orders
```

The default connection is XAMPP's MariaDB (`127.0.0.1:3306`, user `root`, no password,
database `karna_hotel_db`). Override it with `DB_HOST`, `DB_PORT`, `DB_USER`, `DB_PASSWORD`
and `DB_NAME` in `backend/.env`.
