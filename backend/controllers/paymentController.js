const crypto = require('crypto');
const Order = require('../models/Order');
const Payment = require('../models/Payment');
const ApiError = require('../utils/ApiError');
const asyncHandler = require('../utils/asyncHandler');
const env = require('../config/env');
const { getRazorpay } = require('../utils/razorpay');
const { notify } = require('../services/notificationService');

const createPaymentOrder = asyncHandler(async (req, res) => {
  const { orderId } = req.body;
  const order = await Order.findOne({ _id: orderId, user: req.user._id });
  if (!order) throw new ApiError(404, 'Order not found');
  if (order.paymentStatus === 'paid') throw new ApiError(400, 'Order is already paid');
  if (order.status === 'cancelled') throw new ApiError(400, 'Order has been cancelled');
  if (order.paymentMethod !== 'razorpay') throw new ApiError(400, 'This order is not an online payment order');

  const razorpay = getRazorpay();
  const razorpayOrder = await razorpay.orders.create({
    amount: Math.round(order.total * 100),
    currency: env.razorpay.currency,
    receipt: order.orderNumber,
    notes: { orderId: String(order._id), orderNumber: order.orderNumber },
  });

  let payment = await Payment.findOne({ order: order._id, provider: 'razorpay' });
  if (payment) {
    payment.amount = order.total;
    payment.currency = env.razorpay.currency;
    payment.status = 'created';
    payment.razorpayOrderId = razorpayOrder.id;
    payment.failureReason = '';
    await payment.save();
  } else {
    payment = await Payment.create({
      order: order._id,
      user: req.user._id,
      provider: 'razorpay',
      amount: order.total,
      currency: env.razorpay.currency,
      status: 'created',
      razorpayOrderId: razorpayOrder.id,
    });
  }

  res.status(201).json({
    success: true,
    message: 'Payment order created',
    data: {
      keyId: env.razorpay.keyId,
      razorpayOrderId: razorpayOrder.id,
      amount: Math.round(order.total * 100),
      currency: env.razorpay.currency,
      orderNumber: order.orderNumber,
      paymentId: payment._id,
    },
  });
});

const verifyPayment = asyncHandler(async (req, res) => {
  const { razorpay_order_id, razorpay_payment_id, razorpay_signature, orderId } = req.body;
  if (!razorpay_order_id || !razorpay_payment_id || !razorpay_signature) {
    throw new ApiError(400, 'Missing payment verification fields');
  }

  const payment = await Payment.findOne({ razorpayOrderId: razorpay_order_id });
  if (!payment) throw new ApiError(404, 'Payment record not found');
  if (String(payment.user) !== String(req.user._id)) {
    throw new ApiError(403, 'You do not have access to this payment');
  }
  if (orderId && String(orderId) !== String(payment.order)) {
    throw new ApiError(400, 'Payment does not match the supplied order');
  }

  // Always resolve the order from the payment record — never trust a
  // client-supplied orderId to decide which order becomes paid.
  const order = await Order.findById(payment.order);
  if (!order) throw new ApiError(404, 'Order not found');
  if (String(order.user) !== String(req.user._id)) {
    throw new ApiError(403, 'You do not have access to this order');
  }
  if (order.paymentMethod !== 'razorpay') {
    throw new ApiError(400, 'This order is not an online payment order');
  }
  if (order.status === 'cancelled') {
    throw new ApiError(400, 'Order has been cancelled');
  }
  if (Number(payment.amount) !== Number(order.total)) {
    throw new ApiError(400, 'Payment amount does not match the order total');
  }

  if (payment.status === 'paid') {
    return res.json({
      success: true,
      message: 'Payment already verified',
      data: { payment, order },
    });
  }

  const expected = crypto
    .createHmac('sha256', env.razorpay.keySecret)
    .update(`${razorpay_order_id}|${razorpay_payment_id}`)
    .digest('hex');

  const validSignature =
    expected.length === razorpay_signature.length &&
    crypto.timingSafeEqual(Buffer.from(expected), Buffer.from(razorpay_signature));

  if (!validSignature) {
    payment.status = 'failed';
    payment.failureReason = 'Signature verification failed';
    payment.razorpayPaymentId = razorpay_payment_id;
    await payment.save();
    if (order.paymentStatus !== 'paid') {
      order.paymentStatus = 'failed';
      await order.save();
    }
    throw new ApiError(400, 'Payment verification failed. You have not been charged.');
  }

  payment.status = 'paid';
  payment.method = 'razorpay';
  payment.razorpayPaymentId = razorpay_payment_id;
  payment.razorpaySignature = razorpay_signature;
  payment.paidAt = new Date();
  await payment.save();

  if (order.paymentStatus !== 'paid') {
    order.paymentStatus = 'paid';
    if (order.status === 'placed') {
      order.status = 'confirmed';
      order.statusHistory.push({
        status: 'confirmed',
        note: 'Payment received, order confirmed',
        changedBy: req.user._id,
        at: new Date(),
      });
    }
    await order.save();
  }

  await notify({
    userId: order.user,
    title: 'Payment successful',
    message: `Payment of ₹${order.total} for order ${order.orderNumber} was successful.`,
    type: 'payment',
    link: `/orders/${order._id}`,
  });

  res.json({
    success: true,
    message: 'Payment verified successfully',
    data: { order, payment },
  });
});

const confirmCod = asyncHandler(async (req, res) => {
  const { orderId } = req.body;
  const order = await Order.findOne({ _id: orderId, user: req.user._id });
  if (!order) throw new ApiError(404, 'Order not found');
  if (order.paymentMethod !== 'cod') throw new ApiError(400, 'This order is not a cash-on-delivery order');
  if (order.status === 'cancelled') throw new ApiError(400, 'Order has been cancelled');

  // Idempotent: repeated submits/retries reuse the existing COD payment.
  const payment = await Payment.findOneAndUpdate(
    { order: order._id, provider: 'cod' },
    {
      $setOnInsert: {
        order: order._id,
        user: req.user._id,
        provider: 'cod',
        amount: order.total,
        currency: 'INR',
        status: 'pending',
        method: 'cod',
      },
    },
    { upsert: true, new: true, setDefaultsOnInsert: true }
  );

  res.status(201).json({
    success: true,
    message: 'Cash on delivery confirmed. Pay when your order arrives.',
    data: { payment, order },
  });
});

const myPayments = asyncHandler(async (req, res) => {
  const payments = await Payment.find({ user: req.user._id })
    .populate('order', 'orderNumber total status paymentStatus')
    .sort('-createdAt');
  res.json({ success: true, data: { payments } });
});

module.exports = { createPaymentOrder, verifyPayment, confirmCod, myPayments };
