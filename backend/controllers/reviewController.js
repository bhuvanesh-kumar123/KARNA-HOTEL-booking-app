const Review = require('../models/Review');
const Product = require('../models/Product');
const Order = require('../models/Order');
const ApiError = require('../utils/ApiError');
const asyncHandler = require('../utils/asyncHandler');

const createReview = asyncHandler(async (req, res) => {
  const { product: productId, rating, title, comment, order: orderId } = req.body;

  const product = await Product.findById(productId);
  if (!product) throw new ApiError(404, 'Food item not found');

  const existing = await Review.findOne({ user: req.user._id, product: productId });
  if (existing) throw new ApiError(409, 'You have already reviewed this item');

  let verifiedOrder = null;
  if (orderId) {
    const order = await Order.findOne({ _id: orderId, user: req.user._id });
    if (order && order.items.some((i) => String(i.product) === String(productId))) {
      verifiedOrder = order._id;
    }
  } else {
    const order = await Order.findOne({
      user: req.user._id,
      'items.product': productId,
      status: 'delivered',
    });
    if (order) verifiedOrder = order._id;
  }

  const review = await Review.create({
    user: req.user._id,
    product: productId,
    rating,
    title,
    comment,
    order: verifiedOrder,
    status: 'approved',
  });

  await Review.recalculateProductRating(productId);

  res.status(201).json({ success: true, message: 'Review submitted', data: { review } });
});

const productReviews = asyncHandler(async (req, res) => {
  const reviews = await Review.find({ product: req.params.id, status: 'approved' })
    .populate('user', 'name avatar')
    .sort('-createdAt');
  res.json({ success: true, data: { reviews } });
});

const myReviews = asyncHandler(async (req, res) => {
  const reviews = await Review.find({ user: req.user._id })
    .populate('product', 'name image slug')
    .sort('-createdAt');
  res.json({ success: true, data: { reviews } });
});

const featuredReviews = asyncHandler(async (req, res) => {
  const reviews = await Review.find({ status: 'approved', rating: { $gte: 4 } })
    .populate('user', 'name avatar')
    .populate('product', 'name slug')
    .sort('-createdAt')
    .limit(6);
  res.json({ success: true, data: { reviews } });
});

const adminList = asyncHandler(async (req, res) => {
  const filter = {};
  if (req.query.status) filter.status = req.query.status;
  const reviews = await Review.find(filter)
    .populate('user', 'name email')
    .populate('product', 'name image')
    .sort('-createdAt');
  res.json({ success: true, data: { reviews } });
});

const updateStatus = asyncHandler(async (req, res) => {
  const { status } = req.body;
  if (!['pending', 'approved', 'rejected'].includes(status)) {
    throw new ApiError(400, 'Invalid review status');
  }
  const review = await Review.findByIdAndUpdate(req.params.id, { status }, { new: true });
  if (!review) throw new ApiError(404, 'Review not found');
  await Review.recalculateProductRating(review.product);
  res.json({ success: true, message: 'Review status updated', data: { review } });
});

const deleteReview = asyncHandler(async (req, res) => {
  const review = await Review.findByIdAndDelete(req.params.id);
  if (!review) throw new ApiError(404, 'Review not found');
  await Review.recalculateProductRating(review.product);
  res.json({ success: true, message: 'Review deleted' });
});

module.exports = { createReview, productReviews, myReviews, featuredReviews, adminList, updateStatus, deleteReview };
