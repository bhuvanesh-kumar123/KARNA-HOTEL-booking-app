const Coupon = require('../models/Coupon');
const ApiError = require('../utils/ApiError');
const asyncHandler = require('../utils/asyncHandler');
const { buildCart } = require('../services/cartService');
const { validateCoupon } = require('../services/pricingService');
const { calculateTotals } = require('../services/pricingService');

const listPublicCoupons = asyncHandler(async (req, res) => {
  const now = new Date();
  const coupons = await Coupon.find({
    isActive: true,
    startsAt: { $lte: now },
    expiresAt: { $gte: now },
    $or: [{ usageLimit: 0 }, { $expr: { $lt: ['$usedCount', '$usageLimit'] } }],
  }).sort('expiresAt');
  res.json({ success: true, data: { coupons } });
});

const validateCode = asyncHandler(async (req, res) => {
  const cart = await buildCart(req.user);
  const coupon = await validateCoupon(req.body.code, cart.totals.subtotal, req.user);
  const totals = calculateTotals(cart.items, coupon, cart.settings);
  res.json({
    success: true,
    message: `Coupon ${coupon.code} is valid`,
    data: {
      coupon,
      discount: totals.discount,
      total: totals.total,
    },
  });
});

const adminList = asyncHandler(async (req, res) => {
  const coupons = await Coupon.find().sort('-createdAt');
  res.json({ success: true, data: { coupons } });
});

const createCoupon = asyncHandler(async (req, res) => {
  const code = req.body.code.toUpperCase().trim();
  const existing = await Coupon.findOne({ code });
  if (existing) throw new ApiError(409, 'A coupon with this code already exists');
  const coupon = await Coupon.create({ ...req.body, code });
  res.status(201).json({ success: true, message: 'Coupon created', data: { coupon } });
});

const updateCoupon = asyncHandler(async (req, res) => {
  const coupon = await Coupon.findById(req.params.id);
  if (!coupon) throw new ApiError(404, 'Coupon not found');
  Object.assign(coupon, req.body);
  if (req.body.code) coupon.code = req.body.code.toUpperCase().trim();
  await coupon.save();
  res.json({ success: true, message: 'Coupon updated', data: { coupon } });
});

const deleteCoupon = asyncHandler(async (req, res) => {
  const coupon = await Coupon.findByIdAndDelete(req.params.id);
  if (!coupon) throw new ApiError(404, 'Coupon not found');
  res.json({ success: true, message: 'Coupon deleted' });
});

module.exports = {
  listPublicCoupons,
  validateCode,
  adminList,
  createCoupon,
  updateCoupon,
  deleteCoupon,
};
