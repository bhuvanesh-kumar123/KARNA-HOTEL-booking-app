/* eslint-disable no-console */
const { connectDB, disconnectDB } = require('../config/db');
const env = require('../config/env');
const { slugify, round2 } = require('../utils/helpers');

const User = require('../models/User');
const Category = require('../models/Category');
const Product = require('../models/Product');
const Inventory = require('../models/Inventory');
const Coupon = require('../models/Coupon');
const Review = require('../models/Review');
const Order = require('../models/Order');
const Reservation = require('../models/Reservation');
const RestaurantSettings = require('../models/RestaurantSettings');
const Notification = require('../models/Notification');
const Payment = require('../models/Payment');
const Cart = require('../models/Cart');
const Address = require('../models/Address');
const ContactMessage = require('../models/ContactMessage');

const { categories, products, coupons, settings } = require('./data');

const seedDatabase = async ({ destroy = false } = {}) => {
  if (destroy) {
    await Promise.all([
      User.deleteMany({}),
      Category.deleteMany({}),
      Product.deleteMany({}),
      Inventory.deleteMany({}),
      Coupon.deleteMany({}),
      Review.deleteMany({}),
      Order.deleteMany({}),
      Reservation.deleteMany({}),
      RestaurantSettings.deleteMany({}),
      Notification.deleteMany({}),
      Payment.deleteMany({}),
      Cart.deleteMany({}),
      Address.deleteMany({}),
      ContactMessage.deleteMany({}),
    ]);
    console.log('[seed] Database cleared');
    return;
  }

  await RestaurantSettings.deleteMany({});
  await RestaurantSettings.create(settings);
  console.log('[seed] Restaurant settings created');

  const categoryMap = {};
  for (const cat of categories) {
    const doc = await Category.findOneAndUpdate(
      { slug: cat.slug },
      { ...cat, isActive: true },
      { upsert: true, new: true, setDefaultsOnInsert: true }
    );
    categoryMap[cat.slug] = doc._id;
  }
  console.log(`[seed] ${categories.length} categories ready`);

  const productMap = {};
  for (const item of products) {
    const slug = slugify(item.name);
    const doc = await Product.findOneAndUpdate(
      { slug },
      {
        ...item,
        slug,
        category: categoryMap[item.category],
        isAvailable: true,
        stock: 100,
        gallery: [item.image],
      },
      { upsert: true, new: true, setDefaultsOnInsert: true }
    );
    productMap[item.name] = doc;
    await Inventory.findOneAndUpdate(
      { product: doc._id },
      { quantity: 100, lowStockThreshold: 10, unit: 'plates', lastRestockedAt: new Date() },
      { upsert: true, new: true, setDefaultsOnInsert: true }
    );
  }
  console.log(`[seed] ${products.length} food items ready`);

  // Demo accounts
  let admin = await User.findOne({ email: env.seed.adminEmail });
  if (admin) {
    // Never overwrite a password the admin may have changed.
    admin.name = admin.name || 'Karna Admin';
    admin.phone = admin.phone || '9876543210';
    admin.role = 'super_admin';
    admin.isActive = true;
    await admin.save();
  } else {
    admin = await User.create({
      name: 'Karna Admin',
      email: env.seed.adminEmail,
      phone: '9876543210',
      password: env.seed.adminPassword,
      role: 'super_admin',
      isActive: true,
    });
  }

  const kitchen = await User.findOne({ email: 'kitchen@karnahotel.com' });
  if (!kitchen) {
    await User.create({
      name: 'Kitchen Captain',
      email: 'kitchen@karnahotel.com',
      phone: '9876543211',
      password: 'Kitchen@12345',
      role: 'kitchen_staff',
    });
  }

  let customer = await User.findOne({ email: 'customer@example.com' });
  if (!customer) {
    customer = await User.create({
      name: 'Demo Customer',
      email: 'customer@example.com',
      phone: '9876543212',
      password: 'Customer@12345',
      role: 'customer',
    });
  }

  await Address.findOneAndUpdate(
    { user: customer._id, label: 'Home' },
    {
      user: customer._id,
      label: 'Home',
      line1: '45 West Masi Street',
      city: 'Madurai',
      state: 'Tamil Nadu',
      pincode: '625001',
      isDefault: true,
    },
    { upsert: true }
  );
  console.log('[seed] Demo accounts ready');

  for (const coupon of coupons) {
    await Coupon.findOneAndUpdate({ code: coupon.code }, coupon, { upsert: true });
  }
  console.log(`[seed] ${coupons.length} coupons ready`);

  // Reviews on bestsellers
  const reviewTargets = ['Chicken Biryani', 'Dosa', 'Paneer Butter Masala'];
  for (const name of reviewTargets) {
    const product = productMap[name];
    if (!product) continue;
    const exists = await Review.findOne({ user: customer._id, product: product._id });
    if (!exists) {
      await Review.create({
        user: customer._id,
        product: product._id,
        rating: 5,
        title: 'Absolutely delicious',
        comment: `The ${name} was fresh, flavourful and delivered hot. Will order again!`,
        status: 'approved',
      });
    }
    await Review.recalculateProductRating(product._id);
  }
  console.log('[seed] Reviews ready');

  // Sample orders for dashboard / tracking demo
  if ((await Order.countDocuments()) === 0) {
    const line = (name, qty) => {
      const p = productMap[name];
      const price = p.discountPrice != null ? p.discountPrice : p.price;
      return {
        product: p._id,
        name: p.name,
        image: p.image,
        price,
        quantity: qty,
        isVeg: p.isVeg,
      };
    };
    const buildOrder = (items, status, paymentStatus, method, offsetMinutes) => {
      const subtotal = round2(items.reduce((s, i) => s + i.price * i.quantity, 0));
      const tax = round2((subtotal * settings.taxRate) / 100);
      const deliveryFee = subtotal >= settings.freeDeliveryAbove ? 0 : settings.deliveryFee;
      const total = round2(subtotal + tax + deliveryFee);
      const placedAt = new Date(Date.now() - offsetMinutes * 60 * 1000);
      return {
        orderNumber: `KH-DEMO-${Math.random().toString(36).slice(2, 7).toUpperCase()}`,
        user: customer._id,
        items,
        subtotal,
        tax,
        deliveryFee,
        discount: 0,
        total,
        status,
        paymentMethod: method,
        paymentStatus,
        shippingAddress: {
          line1: '45 West Masi Street',
          city: 'Madurai',
          state: 'Tamil Nadu',
          pincode: '625001',
        },
        contactName: customer.name,
        contactPhone: customer.phone,
        statusHistory: [{ status: 'placed', note: 'Order placed', changedBy: customer._id, at: placedAt }],
        estimatedDelivery: new Date(placedAt.getTime() + 55 * 60 * 1000),
        createdAt: placedAt,
        updatedAt: placedAt,
        deliveredAt: status === 'delivered' ? placedAt : undefined,
      };
    };

    const samples = [
      buildOrder([line('Chicken Biryani', 2), line('Gulab Jamun', 1)], 'delivered', 'paid', 'razorpay', 60 * 26),
      buildOrder([line('Veg Meals', 2), line('Filter Coffee', 2)], 'preparing', 'pending', 'cod', 35),
      buildOrder([line('Paneer Butter Masala', 1), line('Parotta', 2)], 'placed', 'pending', 'cod', 8),
    ];
    for (const sample of samples) {
      const created = await Order.create(sample);
      if (sample.paymentMethod === 'razorpay') {
        await Payment.create({
          order: created._id,
          user: customer._id,
          provider: 'razorpay',
          amount: created.total,
          status: 'paid',
          method: 'upi',
          razorpayOrderId: `order_demo_${Date.now()}`,
          razorpayPaymentId: `pay_demo_${Date.now()}`,
          paidAt: created.createdAt,
        });
      }
    }
    console.log('[seed] Sample orders created');
  }

  if ((await Reservation.countDocuments()) === 0) {
    const tomorrow = new Date(Date.now() + 24 * 60 * 60 * 1000).toISOString().slice(0, 10);
    await Reservation.create({
      user: customer._id,
      name: customer.name,
      email: customer.email,
      phone: customer.phone,
      date: tomorrow,
      time: '19:30',
      guests: 2,
      status: 'confirmed',
      tableNumber: 'T-07',
      notes: 'Window seat if possible',
    });
    console.log('[seed] Sample reservation created');
  }

  console.log('\n[seed] Done. Demo credentials:');
  console.log(`  Super Admin : ${env.seed.adminEmail} / ${env.seed.adminPassword}`);
  console.log('  Kitchen     : kitchen@karnahotel.com / Kitchen@12345');
  console.log('  Customer    : customer@example.com / Customer@12345\n');
};

const ensureSeed = async () => {
  const count = await User.countDocuments();
  if (count === 0) {
    console.log('[seed] Empty database detected — seeding initial data...');
    await seedDatabase({ destroy: false });
  }
};

module.exports = { seedDatabase, ensureSeed };

if (require.main === module) {
  (async () => {
    try {
      await connectDB();
      const destroy = process.argv.includes('--destroy');
      await seedDatabase({ destroy });
      if (!destroy) await ensureSeed();
      await disconnectDB();
      process.exit(0);
    } catch (err) {
      console.error('[seed] Failed:', err);
      process.exit(1);
    }
  })();
}
