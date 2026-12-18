const Order = require('../models/Order');
const User = require('../models/User');
const Payment = require('../models/Payment');
const Product = require('../models/Product');
const Inventory = require('../models/Inventory');
const Reservation = require('../models/Reservation');
const Review = require('../models/Review');
const ContactMessage = require('../models/ContactMessage');
const RestaurantSettings = require('../models/RestaurantSettings');
const ApiError = require('../utils/ApiError');
const asyncHandler = require('../utils/asyncHandler');
const { changeStatus } = require('../services/orderService');

const startOfToday = () => {
  const d = new Date();
  d.setHours(0, 0, 0, 0);
  return d;
};

// Escape user input before building a RegExp so a stray "(" cannot throw a
// 500 (and to keep search input bounded).
const escapeRegex = (value) => String(value).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

const getAnalytics = asyncHandler(async (req, res) => {
  const today = startOfToday();
  const monthStart = new Date();
  monthStart.setDate(1);
  monthStart.setHours(0, 0, 0, 0);

  const [
    revenueAgg,
    totalOrders,
    totalCustomers,
    todayOrders,
    pendingOrders,
    completedOrders,
    monthOrders,
    popularItems,
    dailySales,
    monthlyRevenue,
    recentOrders,
    lowStock,
    pendingReservations,
    pendingReviews,
    unreadMessages,
    avgOrderAgg,
  ] = await Promise.all([
    Order.aggregate([
      { $match: { status: { $ne: 'cancelled' }, paymentStatus: 'paid' } },
      { $group: { _id: null, total: { $sum: '$total' } } },
    ]),
    Order.countDocuments(),
    User.countDocuments({ role: 'customer' }),
    Order.countDocuments({ createdAt: { $gte: today } }),
    Order.countDocuments({ status: { $in: ['placed', 'confirmed', 'preparing', 'ready', 'out_for_delivery'] } }),
    Order.countDocuments({ status: 'delivered' }),
    Order.countDocuments({ createdAt: { $gte: monthStart } }),
    Order.aggregate([
      { $match: { status: { $ne: 'cancelled' } } },
      { $unwind: '$items' },
      {
        $group: {
          _id: '$items.name',
          quantity: { $sum: '$items.quantity' },
          revenue: { $sum: { $multiply: ['$items.price', '$items.quantity'] } },
        },
      },
      { $sort: { quantity: -1 } },
      { $limit: 8 },
    ]),
    Order.aggregate([
      { $match: { createdAt: { $gte: new Date(Date.now() - 6 * 24 * 60 * 60 * 1000) }, status: { $ne: 'cancelled' } } },
      {
        $group: {
          _id: { $dateToString: { format: '%Y-%m-%d', date: '$createdAt' } },
          revenue: { $sum: '$total' },
          orders: { $sum: 1 },
        },
      },
      { $sort: { _id: 1 } },
    ]),
    Order.aggregate([
      { $match: { status: { $ne: 'cancelled' } } },
      {
        $group: {
          _id: { $dateToString: { format: '%Y-%m', date: '$createdAt' } },
          revenue: { $sum: '$total' },
          orders: { $sum: 1 },
        },
      },
      { $sort: { _id: -1 } },
      { $limit: 12 },
    ]),
    Order.find().sort('-createdAt').limit(8).populate('user', 'name email'),
    Inventory.countDocuments({ $expr: { $lte: ['$quantity', '$lowStockThreshold'] } }),
    Reservation.countDocuments({ status: 'pending' }),
    Review.countDocuments({ status: 'pending' }),
    ContactMessage.countDocuments({ isRead: false }),
    Order.aggregate([
      { $match: { status: { $ne: 'cancelled' }, paymentStatus: 'paid' } },
      { $group: { _id: null, avg: { $avg: '$total' } } },
    ]),
  ]);

  res.json({
    success: true,
    data: {
      revenue: revenueAgg.length ? Math.round(revenueAgg[0].total * 100) / 100 : 0,
      averageOrderValue: avgOrderAgg.length ? Math.round(avgOrderAgg[0].avg * 100) / 100 : 0,
      totalOrders,
      totalCustomers,
      todayOrders,
      pendingOrders,
      completedOrders,
      monthOrders,
      popularItems: popularItems.map((p) => ({ name: p._id, quantity: p.quantity, revenue: p.revenue })),
      dailySales: dailySales.map((d) => ({ date: d._id, revenue: d.revenue, orders: d.orders })),
      monthlyRevenue: monthlyRevenue.reverse().map((m) => ({ month: m._id, revenue: m.revenue, orders: m.orders })),
      recentOrders,
      lowStock,
      pendingReservations,
      pendingReviews,
      unreadMessages,
    },
  });
});

const listOrders = asyncHandler(async (req, res) => {
  const page = Math.max(1, Number(req.query.page) || 1);
  const limit = Math.min(100, Number(req.query.limit) || 20);
  const filter = {};
  if (req.query.status) filter.status = req.query.status;
  if (req.query.paymentStatus) filter.paymentStatus = req.query.paymentStatus;
  if (req.query.search) {
    const term = String(req.query.search).trim().slice(0, 80);
    if (term) {
      const regex = new RegExp(escapeRegex(term), 'i');
      filter.$or = [
        { orderNumber: regex },
        { contactName: regex },
        { contactPhone: regex },
      ];
    }
  }

  const [orders, total] = await Promise.all([
    Order.find(filter)
      .populate('user', 'name email phone')
      .sort('-createdAt')
      .skip((page - 1) * limit)
      .limit(limit),
    Order.countDocuments(filter),
  ]);

  res.json({
    success: true,
    data: { orders, pagination: { total, page, limit, pages: Math.ceil(total / limit) } },
  });
});

const updateOrderStatus = asyncHandler(async (req, res) => {
  const order = await Order.findById(req.params.id);
  if (!order) throw new ApiError(404, 'Order not found');
  if (
    req.user.role === 'kitchen_staff' &&
    !['confirmed', 'preparing', 'ready'].includes(req.body.status)
  ) {
    throw new ApiError(403, 'Kitchen staff can only confirm, prepare or mark orders ready');
  }
  await changeStatus(order, req.body.status, req.user, req.body.note || '');
  res.json({ success: true, message: `Order marked ${req.body.status}`, data: { order } });
});

const listCustomers = asyncHandler(async (req, res) => {
  const page = Math.max(1, Number(req.query.page) || 1);
  const limit = Math.min(100, Number(req.query.limit) || 20);
  const filter = { role: 'customer' };
  if (req.query.search) {
    const term = String(req.query.search).trim().slice(0, 80);
    if (term) {
      const regex = new RegExp(escapeRegex(term), 'i');
      filter.$or = [
        { name: regex },
        { email: regex },
        { phone: regex },
      ];
    }
  }

  const [customers, total] = await Promise.all([
    User.find(filter).sort('-createdAt').skip((page - 1) * limit).limit(limit),
    User.countDocuments(filter),
  ]);

  // Attach order stats per customer.
  const withStats = await Promise.all(
    customers.map(async (customer) => {
      const [orders, spent] = await Promise.all([
        Order.countDocuments({ user: customer._id }),
        Order.aggregate([
          { $match: { user: customer._id, status: { $ne: 'cancelled' } } },
          { $group: { _id: null, total: { $sum: '$total' } } },
        ]),
      ]);
      return {
        ...customer.toJSON(),
        orderCount: orders,
        totalSpent: spent.length ? spent[0].total : 0,
      };
    })
  );

  res.json({
    success: true,
    data: { customers: withStats, pagination: { total, page, limit, pages: Math.ceil(total / limit) } },
  });
});

const toggleCustomer = asyncHandler(async (req, res) => {
  const customer = await User.findOne({ _id: req.params.id, role: 'customer' });
  if (!customer) throw new ApiError(404, 'Customer not found');
  customer.isActive = !customer.isActive;
  await customer.save();
  res.json({
    success: true,
    message: customer.isActive ? 'Customer activated' : 'Customer deactivated',
    data: { customer },
  });
});

const listPayments = asyncHandler(async (req, res) => {
  const payments = await Payment.find()
    .populate('user', 'name email')
    .populate('order', 'orderNumber total status')
    .sort('-createdAt')
    .limit(200);
  res.json({ success: true, data: { payments } });
});

const listStaff = asyncHandler(async (req, res) => {
  const staff = await User.find({ role: { $in: ['kitchen_staff', 'admin', 'super_admin'] } }).sort('role name');
  res.json({ success: true, data: { staff } });
});

const createStaff = asyncHandler(async (req, res) => {
  const { name, email, phone, password, role } = req.body;

  if (['admin', 'super_admin'].includes(role) && req.user.role !== 'super_admin') {
    throw new ApiError(403, 'Only a super admin can create admin accounts');
  }
  const existing = await User.findOne({ email });
  if (existing) throw new ApiError(409, 'An account with this email already exists');

  const staff = await User.create({ name, email, phone, password, role });
  res.status(201).json({ success: true, message: 'Staff account created', data: { staff } });
});

const updateStaff = asyncHandler(async (req, res) => {
  const staff = await User.findOne({ _id: req.params.id, role: { $ne: 'customer' } });
  if (!staff) throw new ApiError(404, 'Staff member not found');
  if (String(staff._id) === String(req.user._id)) {
    throw new ApiError(400, 'You cannot modify your own account here');
  }
  if (staff.role === 'super_admin' && req.user.role !== 'super_admin') {
    throw new ApiError(403, 'Only a super admin can modify another super admin');
  }
  if (req.body.role && ['admin', 'super_admin'].includes(req.body.role) && req.user.role !== 'super_admin') {
    throw new ApiError(403, 'Only a super admin can assign admin roles');
  }
  if (req.body.role) staff.role = req.body.role;
  if (req.body.isActive !== undefined) staff.isActive = req.body.isActive;
  if (req.body.name) staff.name = req.body.name;
  if (req.body.phone) staff.phone = req.body.phone;
  await staff.save();
  res.json({ success: true, message: 'Staff updated', data: { staff } });
});

const getSettings = asyncHandler(async (req, res) => {
  const settings = await RestaurantSettings.getSettings();
  res.json({ success: true, data: { settings } });
});

const updateSettings = asyncHandler(async (req, res) => {
  const settings = await RestaurantSettings.getSettings();
  const allowed = [
    'name',
    'tagline',
    'description',
    'phone',
    'email',
    'address',
    'openingHours',
    'taxRate',
    'deliveryFee',
    'freeDeliveryAbove',
    'minOrder',
    'isOpen',
    'mapUrl',
    'social',
  ];
  allowed.forEach((field) => {
    if (req.body[field] !== undefined) settings[field] = req.body[field];
  });
  await settings.save();
  res.json({ success: true, message: 'Settings updated', data: { settings } });
});

const getReports = asyncHandler(async (req, res) => {
  const [daily, monthly, topProducts, statusBreakdown, paymentBreakdown] = await Promise.all([
    Order.aggregate([
      { $match: { createdAt: { $gte: new Date(Date.now() - 29 * 24 * 60 * 60 * 1000) }, status: { $ne: 'cancelled' } } },
      {
        $group: {
          _id: { $dateToString: { format: '%Y-%m-%d', date: '$createdAt' } },
          revenue: { $sum: '$total' },
          orders: { $sum: 1 },
        },
      },
      { $sort: { _id: 1 } },
    ]),
    Order.aggregate([
      { $match: { status: { $ne: 'cancelled' } } },
      {
        $group: {
          _id: { $dateToString: { format: '%Y-%m', date: '$createdAt' } },
          revenue: { $sum: '$total' },
          orders: { $sum: 1 },
        },
      },
      { $sort: { _id: 1 } },
    ]),
    Order.aggregate([
      { $match: { status: { $ne: 'cancelled' } } },
      { $unwind: '$items' },
      {
        $group: {
          _id: '$items.name',
          quantity: { $sum: '$items.quantity' },
          revenue: { $sum: { $multiply: ['$items.price', '$items.quantity'] } },
        },
      },
      { $sort: { revenue: -1 } },
      { $limit: 10 },
    ]),
    Order.aggregate([{ $group: { _id: '$status', count: { $sum: 1 } } }]),
    Payment.aggregate([{ $group: { _id: '$status', count: { $sum: 1 }, amount: { $sum: '$amount' } } }]),
  ]);

  res.json({
    success: true,
    data: {
      daily: daily.map((d) => ({ date: d._id, revenue: d.revenue, orders: d.orders })),
      monthly: monthly.map((m) => ({ month: m._id, revenue: m.revenue, orders: m.orders })),
      topProducts: topProducts.map((p) => ({ name: p._id, quantity: p.quantity, revenue: p.revenue })),
      statusBreakdown: statusBreakdown.map((s) => ({ status: s._id, count: s.count })),
      paymentBreakdown: paymentBreakdown.map((p) => ({ status: p._id, count: p.count, amount: p.amount })),
    },
  });
});

const kitchenOrders = asyncHandler(async (req, res) => {
  const filter = { status: { $in: ['placed', 'confirmed', 'preparing', 'ready'] } };
  if (req.query.status) filter.status = req.query.status;
  const orders = await Order.find(filter).sort('createdAt');
  res.json({ success: true, data: { orders } });
});

const listContactMessages = asyncHandler(async (req, res) => {
  const messages = await ContactMessage.find().sort('-createdAt');
  res.json({ success: true, data: { messages } });
});

module.exports = {
  getAnalytics,
  listOrders,
  updateOrderStatus,
  listCustomers,
  toggleCustomer,
  listPayments,
  listStaff,
  createStaff,
  updateStaff,
  getSettings,
  updateSettings,
  getReports,
  kitchenOrders,
  listContactMessages,
};
