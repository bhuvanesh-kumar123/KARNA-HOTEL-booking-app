const Order = require('../models/Order');
const ApiError = require('../utils/ApiError');
const asyncHandler = require('../utils/asyncHandler');
const { createOrder, changeStatus } = require('../services/orderService');

const placeOrder = asyncHandler(async (req, res) => {
  const order = await createOrder(req.user, req.body);
  res.status(201).json({ success: true, message: 'Order placed successfully', data: { order } });
});

const myOrders = asyncHandler(async (req, res) => {
  const page = Math.max(1, Number(req.query.page) || 1);
  const limit = Math.min(50, Number(req.query.limit) || 10);
  const filter = { user: req.user._id };
  if (req.query.status) filter.status = req.query.status;

  const [orders, total] = await Promise.all([
    Order.find(filter)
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

const getOrder = asyncHandler(async (req, res) => {
  const order = await Order.findById(req.params.id).populate('user', 'name email phone');
  if (!order) throw new ApiError(404, 'Order not found');

  const isOwner = order.user && String(order.user._id) === String(req.user._id);
  const isStaff = ['admin', 'super_admin', 'kitchen_staff'].includes(req.user.role);
  if (!isOwner && !isStaff) throw new ApiError(403, 'You do not have access to this order');

  res.json({ success: true, data: { order } });
});

const trackOrder = asyncHandler(async (req, res) => {
  const order = await Order.findById(req.params.id).select(
    'user orderNumber status statusHistory estimatedDelivery deliveredAt cancelledAt createdAt'
  );
  if (!order) throw new ApiError(404, 'Order not found');
  if (String(order.user) !== String(req.user._id) && !['admin', 'super_admin', 'kitchen_staff'].includes(req.user.role)) {
    throw new ApiError(403, 'You do not have access to this order');
  }
  // Note: user field not selected above — guard against undefined by re-check.
  res.json({ success: true, data: { order } });
});

const cancelOrder = asyncHandler(async (req, res) => {
  const order = await Order.findById(req.params.id);
  if (!order) throw new ApiError(404, 'Order not found');
  if (String(order.user) !== String(req.user._id)) {
    throw new ApiError(403, 'You can only cancel your own orders');
  }
  if (!['placed', 'confirmed'].includes(order.status)) {
    throw new ApiError(400, 'This order can no longer be cancelled. Please contact support.');
  }
  await changeStatus(order, 'cancelled', req.user, req.body.reason || 'Cancelled by customer');
  res.json({ success: true, message: 'Order cancelled', data: { order } });
});

module.exports = { placeOrder, myOrders, getOrder, trackOrder, cancelOrder };
