const request = require('supertest');
const app = require('../app');
const User = require('../models/User');
const Category = require('../models/Category');
const Product = require('../models/Product');
const Inventory = require('../models/Inventory');
const Coupon = require('../models/Coupon');

const ADMIN = {
  name: 'Test Admin',
  email: 'admin@test.com',
  phone: '9000000001',
  password: 'Admin@12345',
  role: 'super_admin',
};

const CUSTOMER = {
  name: 'Test Customer',
  email: 'customer@test.com',
  phone: '9000000002',
  password: 'Customer@12345',
};

const authHeader = (token) => ({ Authorization: `Bearer ${token}` });

const createAdmin = async () => {
  const admin = await User.create(ADMIN);
  const res = await request(app)
    .post('/api/auth/login')
    .send({ email: ADMIN.email, password: ADMIN.password });
  return { admin, token: res.body.data.token };
};

const createCustomer = async () => {
  const res = await request(app).post('/api/auth/register').send(CUSTOMER);
  return { token: res.body.data.token, user: res.body.data.user };
};

const createCatalog = async () => {
  const category = await Category.create({ name: 'Test Curries', slug: 'test-curries', type: 'both' });
  const product = await Product.create({
    name: 'Test Paneer Curry',
    slug: 'test-paneer-curry',
    description: 'A rich and creamy paneer curry used for integration testing.',
    price: 320,
    isVeg: true,
    category: category._id,
    stock: 50,
  });
  await Inventory.create({ product: product._id, quantity: 50, lowStockThreshold: 5 });
  return { category, product };
};

const placeOrder = async (token, overrides = {}) => {
  const { product } = await createCatalogIfNeeded();
  await request(app).post('/api/cart').set(authHeader(token)).send({ productId: product._id, quantity: 1 });
  return request(app)
    .post('/api/orders')
    .set(authHeader(token))
    .send({
      contactName: 'Test Customer',
      contactPhone: '9000000002',
      shippingAddress: {
        line1: '12 Test Street',
        city: 'Madurai',
        state: 'Tamil Nadu',
        pincode: '625001',
      },
      paymentMethod: 'cod',
      ...overrides,
    });
};

let cachedCatalog = null;
const createCatalogIfNeeded = async () => {
  if (!cachedCatalog) cachedCatalog = await createCatalog();
  return cachedCatalog;
};

beforeEach(() => {
  cachedCatalog = null;
});

describe('Health & auth', () => {
  test('health endpoint responds', async () => {
    const res = await request(app).get('/api/health');
    expect(res.status).toBe(200);
    expect(res.body.data).toHaveProperty('env');
  });

  test('registers a customer and rejects duplicate email', async () => {
    const res = await request(app).post('/api/auth/register').send(CUSTOMER);
    expect(res.status).toBe(201);
    expect(res.body.data.token).toBeTruthy();
    expect(res.body.data.user.role).toBe('customer');

    const duplicate = await request(app).post('/api/auth/register').send(CUSTOMER);
    expect(duplicate.status).toBe(409);
  });

  test('logs in and reads the current profile', async () => {
    const { token } = await createCustomer();
    const res = await request(app).get('/api/auth/me').set(authHeader(token));
    expect(res.status).toBe(200);
    expect(res.body.data.user.email).toBe(CUSTOMER.email);
  });

  test('rejects unauthenticated access to protected routes', async () => {
    const res = await request(app).get('/api/cart');
    expect(res.status).toBe(401);
  });
});

describe('Catalog & cart', () => {
  test('public can list products and categories', async () => {
    const { category, product } = await createCatalog();
    const products = await request(app).get('/api/products');
    expect(products.status).toBe(200);
    expect(products.body.data.products).toHaveLength(1);

    const categories = await request(app).get('/api/categories');
    expect(categories.status).toBe(200);
    expect(categories.body.data.categories[0]._id).toBe(String(category._id));

    const single = await request(app).get(`/api/products/${product.slug}`);
    expect(single.status).toBe(200);
    expect(single.body.data.product.name).toBe(product.name);
  });

  test('cart totals are computed on the server', async () => {
    const { token } = await createCustomer();
    const { product } = await createCatalog();

    const added = await request(app)
      .post('/api/cart')
      .set(authHeader(token))
      .send({ productId: product._id, quantity: 2 });

    expect(added.status).toBe(201);
    expect(added.body.data.totals.subtotal).toBe(640);
    expect(added.body.data.totals.tax).toBe(32);
    expect(added.body.data.totals.total).toBe(721); // 640 + 5% tax + 49 delivery
  });

  test('coupon validation applies a percentage discount', async () => {
    const { token } = await createCustomer();
    const { product } = await createCatalog();
    await Coupon.create({
      code: 'TEST10',
      type: 'percentage',
      value: 10,
      minOrder: 100,
      maxDiscount: 100,
      expiresAt: new Date(Date.now() + 86400000),
    });

    await request(app).post('/api/cart').set(authHeader(token)).send({ productId: product._id, quantity: 2 });
    const res = await request(app)
      .post('/api/cart/coupon')
      .set(authHeader(token))
      .send({ code: 'TEST10' });

    expect(res.status).toBe(200);
    expect(res.body.data.totals.discount).toBe(64);
  });
});

describe('Orders', () => {
  test('creates an order from the cart and ignores client totals', async () => {
    const { token } = await createCustomer();
    const res = await placeOrder(token, { total: 1, subtotal: 1, tax: 0 });

    expect(res.status).toBe(201);
    expect(res.body.data.order.total).toBe(385); // 320 + 16 tax + 49 delivery
    expect(res.body.data.order.status).toBe('placed');
    expect(res.body.data.order.paymentStatus).toBe('pending');
  });

  test('rejects orders with an empty cart', async () => {
    const { token } = await createCustomer();
    const res = await request(app)
      .post('/api/orders')
      .set(authHeader(token))
      .send({
        contactName: 'Test Customer',
        contactPhone: '9000000002',
        shippingAddress: { line1: '12 Test Street', city: 'Madurai', state: 'Tamil Nadu', pincode: '625001' },
        paymentMethod: 'cod',
      });
    expect(res.status).toBe(400);
  });

  test('lists my orders and tracks one', async () => {
    const { token } = await createCustomer();
    const created = await placeOrder(token);
    const orderId = created.body.data.order._id;

    const mine = await request(app).get('/api/orders/my').set(authHeader(token));
    expect(mine.status).toBe(200);
    expect(mine.body.data.orders).toHaveLength(1);

    const track = await request(app).get(`/api/orders/${orderId}/track`).set(authHeader(token));
    expect(track.status).toBe(200);
    expect(track.body.data.order.statusHistory.length).toBeGreaterThan(0);
  });

  test('customer can cancel while order is placed', async () => {
    const { token } = await createCustomer();
    const created = await placeOrder(token);
    const orderId = created.body.data.order._id;

    const res = await request(app)
      .put(`/api/orders/${orderId}/cancel`)
      .set(authHeader(token))
      .send({ reason: 'Changed my mind' });
    expect(res.status).toBe(200);
    expect(res.body.data.order.status).toBe('cancelled');
  });
});

describe('Admin', () => {
  test('admin can create and update a product', async () => {
    const { token } = await createAdmin();
    const category = await Category.create({ name: 'Admin Cat', slug: 'admin-cat', type: 'both' });

    const created = await request(app)
      .post('/api/products')
      .set(authHeader(token))
      .send({
        name: 'Admin Special',
        description: 'A special dish created through the admin API integration test.',
        price: 250,
        isVeg: false,
        category: category._id,
      });

    expect(created.status).toBe(201);
    const productId = created.body.data.product._id;

    const updated = await request(app)
      .put(`/api/products/${productId}`)
      .set(authHeader(token))
      .send({ price: 275 });
    expect(updated.status).toBe(200);
    expect(updated.body.data.product.price).toBe(275);
  });

  test('admin advances order status and analytics reflect it', async () => {
    const { token: customerToken } = await createCustomer();
    const created = await placeOrder(customerToken);
    const orderId = created.body.data.order._id;

    const { token: adminToken } = await createAdmin();
    const update = await request(app)
      .put(`/api/admin/orders/${orderId}/status`)
      .set(authHeader(adminToken))
      .send({ status: 'confirmed', note: 'Kitchen accepted' });
    expect(update.status).toBe(200);
    expect(update.body.data.order.status).toBe('confirmed');

    const analytics = await request(app).get('/api/admin/analytics').set(authHeader(adminToken));
    expect(analytics.status).toBe(200);
    expect(analytics.body.data.totalOrders).toBe(1);
    expect(analytics.body.data.pendingOrders).toBe(1);
  });

  test('kitchen staff cannot access admin-only endpoints', async () => {
    const kitchen = await User.create({
      name: 'Kitchen Staff',
      email: 'kitchen@test.com',
      phone: '9000000003',
      password: 'Kitchen@12345',
      role: 'kitchen_staff',
    });
    const login = await request(app)
      .post('/api/auth/login')
      .send({ email: kitchen.email, password: 'Kitchen@12345' });
    const token = login.body.data.token;

    const res = await request(app).get('/api/admin/analytics').set(authHeader(token));
    expect(res.status).toBe(403);
  });

  test('reports and customer listing respond for admin', async () => {
    const { token } = await createAdmin();
    await createCustomer();

    const reports = await request(app).get('/api/admin/reports').set(authHeader(token));
    expect(reports.status).toBe(200);
    expect(reports.body.data).toHaveProperty('daily');

    const customers = await request(app).get('/api/admin/customers').set(authHeader(token));
    expect(customers.status).toBe(200);
    expect(customers.body.data.customers.length).toBe(1);
  });

  test('admin can manage coupons', async () => {
    const { token } = await createAdmin();
    const created = await request(app)
      .post('/api/coupons')
      .set(authHeader(token))
      .send({
        code: 'ADMIN20',
        type: 'flat',
        value: 20,
        expiresAt: new Date(Date.now() + 86400000).toISOString(),
      });
    expect(created.status).toBe(201);

    const list = await request(app).get('/api/coupons').set(authHeader(token));
    expect(list.body.data.coupons).toHaveLength(1);
  });
});

describe('Reservations, reviews & contact', () => {
  test('reservation availability and creation work publicly', async () => {
    const date = new Date(Date.now() + 86400000).toISOString().slice(0, 10);
    const availability = await request(app).get(`/api/reservations/availability?date=${date}`);
    expect(availability.status).toBe(200);
    expect(availability.body.data.slots.length).toBeGreaterThan(0);

    const created = await request(app).post('/api/reservations').send({
      name: 'Guest User',
      email: 'guest@test.com',
      phone: '9000000004',
      date,
      time: '19:00',
      guests: 4,
      notes: 'Window seat',
    });
    expect(created.status).toBe(201);
    expect(created.body.data.reservation.status).toBe('pending');
  });

  test('customer can review a product once', async () => {
    const { token } = await createCustomer();
    const { product } = await createCatalog();

    const first = await request(app)
      .post('/api/reviews')
      .set(authHeader(token))
      .send({ product: product._id, rating: 5, comment: 'Absolutely delicious!' });
    expect(first.status).toBe(201);

    const second = await request(app)
      .post('/api/reviews')
      .set(authHeader(token))
      .send({ product: product._id, rating: 4, comment: 'Trying to review twice' });
    expect(second.status).toBe(409);

    const featured = await request(app).get('/api/reviews/featured');
    expect(featured.body.data.reviews).toHaveLength(1);
  });

  test('contact form stores a message for admins', async () => {
    await createAdmin();
    const res = await request(app).post('/api/contact').send({
      name: 'Guest User',
      email: 'guest@test.com',
      subject: 'Table for a birthday',
      message: 'Do you offer a birthday cake?',
    });
    expect(res.status).toBe(201);
  });
});
