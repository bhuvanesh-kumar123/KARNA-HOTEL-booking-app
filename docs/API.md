# KARNA HOTEL — REST API Reference

Base URL: `http://localhost:5000/api`

All responses use a consistent envelope:

```json
{ "success": true, "message": "...", "data": { } }
```

Errors:

```json
{ "success": false, "message": "Validation failed", "errors": [...] }
```

Auth: send `Authorization: Bearer <jwt>`.

## Auth — `/api/auth`
| Method | Path | Access | Description |
| --- | --- | --- | --- |
| POST | `/register` | public | Create customer account |
| POST | `/login` | public | Login, returns JWT + user |
| GET | `/me` | auth | Current user |
| POST | `/logout` | auth | Logout (client discards token) |
| POST | `/forgot-password` | public | Email reset link/token |
| POST | `/reset-password/:token` | public | Reset password |
| PUT | `/change-password` | auth | Change password |

## Users — `/api/users`
| Method | Path | Access |
| --- | --- | --- |
| GET/PUT | `/profile` | auth |
| GET | `/addresses` | auth |
| POST | `/addresses` | auth |
| PUT/DELETE | `/addresses/:id` | auth (owner) |

## Products — `/api/products`
| Method | Path | Access | Notes |
| --- | --- | --- | --- |
| GET | `/` | public | `?isVeg=&category=&search=&bestseller=&sort=&page=&limit=` |
| GET | `/:slug` | public | By id or slug |
| GET | `/:id/reviews` | public | Approved reviews |

## Categories — `/api/categories`
Public `GET /`, `GET /:slug`. Admin: `POST /`, `PUT /:id`, `DELETE /:id`.

## Cart — `/api/cart`
| Method | Path | Notes |
| --- | --- | --- |
| GET | `/` | Hydrated cart + server totals |
| POST | `/` | `{ productId, quantity }` |
| PUT | `/:productId` | `{ quantity }` (0 removes) |
| DELETE | `/:productId` | Remove item |
| DELETE | `/` | Clear |
| POST | `/coupon` | `{ code }` apply |
| DELETE | `/coupon` | Remove coupon |

## Orders — `/api/orders`
| Method | Path | Access | Notes |
| --- | --- | --- | --- |
| POST | `/` | auth | Create order from cart (validates totals) |
| GET | `/my` | auth | Customer order history |
| GET | `/:id` | auth/owner/admin | Order detail |
| GET | `/:id/track` | owner/admin | Status timeline |
| PUT | `/:id/cancel` | owner | Cancel while placed/confirmed |

## Payments — `/api/payments`
| Method | Path | Access | Notes |
| --- | --- | --- | --- |
| POST | `/create-order` | auth | `{ orderId }` → Razorpay order |
| POST | `/verify` | auth | Verify signature, mark paid |
| POST | `/cod` | auth | `{ orderId }` confirm COD |
| GET | `/my` | auth | Payment history |

## Coupons — `/api/coupons`
Public `POST /validate`. Admin `GET /`, `POST /`, `PUT /:id`, `DELETE /:id`.

## Reviews — `/api/reviews`
`POST /` (auth), `GET /my` (auth), admin `GET /`, `PUT /:id/status`, `DELETE /:id`.

## Reservations — `/api/reservations`
`POST /` (public/auth), `GET /availability?date=&time=&guests=`, `GET /my` (auth).
Admin: `GET /`, `PUT /:id/status`.

## Inventory — `/api/inventory`
Admin: `GET /`, `PUT /:id`, `PUT /:id/restock`.

## Notifications — `/api/notifications`
`GET /`, `PUT /:id/read`, `PUT /read-all`, `DELETE /:id`.

## Contact
`POST /api/contact` — public message (stored as notification for admins).

## Admin — `/api/admin`
| Method | Path | Notes |
| --- | --- | --- |
| GET | `/analytics` | Revenue, orders, customers, charts, popular items |
| GET | `/orders` | `?status=&page=` |
| PUT | `/orders/:id/status` | Update status + history |
| GET | `/customers` | Customer list |
| PUT | `/customers/:id/toggle` | Activate/deactivate |
| GET | `/payments` | Payment list |
| GET | `/staff` | Staff list |
| POST | `/staff` | Create staff/admin |
| PUT | `/staff/:id` | Update role/status |
| GET | `/settings` | Restaurant settings |
| PUT | `/settings` | Update settings |
| GET | `/reports` | Sales by day/month, top products |
| GET | `/kitchen/orders` | Kitchen queue |

Admin product/category/coupon/reservation/review/inventory mutations are exposed under
their own resource routers with `authorize('admin','super_admin')`.
