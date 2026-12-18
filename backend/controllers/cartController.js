const Cart = require('../models/Cart');
const Product = require('../models/Product');
const ApiError = require('../utils/ApiError');
const asyncHandler = require('../utils/asyncHandler');
const { buildCart, addItem } = require('../services/cartService');
const { validateCoupon } = require('../services/pricingService');

// Every cart response carries the same shape (including minOrder) so the
// frontend never loses the restaurant's minimum-order rule after a mutation.
const serializeCart = (data) => ({
  items: data.items,
  totals: data.totals,
  itemCount: data.itemCount,
  coupon: data.cart.coupon || null,
  minOrder: data.settings.minOrder,
});

const getCart = asyncHandler(async (req, res) => {
  const data = await buildCart(req.user);
  res.json({ success: true, data: serializeCart(data) });
});

const addToCart = asyncHandler(async (req, res) => {
  await addItem(req.user, req.body.productId, req.body.quantity || 1);
  const data = await buildCart(req.user);
  res.status(201).json({
    success: true,
    message: 'Added to cart',
    data: serializeCart(data),
  });
});

const updateCartItem = asyncHandler(async (req, res) => {
  const cart = await Cart.findOne({ user: req.user._id });
  if (!cart) throw new ApiError(404, 'Cart is empty');

  const item = cart.items.find((i) => String(i.product) === req.params.productId);
  if (!item) throw new ApiError(404, 'Item not in cart');

  const quantity = Number(req.body.quantity);
  if (!Number.isFinite(quantity) || quantity <= 0) {
    cart.items = cart.items.filter((i) => String(i.product) !== req.params.productId);
  } else {
    const product = await Product.findById(req.params.productId);
    if (!product) throw new ApiError(404, 'Food item not found');
    // Out of stock or unavailable — drop the line instead of writing a 0
    // quantity, which violates the cart schema (min: 1).
    if (!product.isAvailable || product.stock <= 0) {
      cart.items = cart.items.filter((i) => String(i.product) !== req.params.productId);
    } else {
      item.quantity = Math.min(quantity, product.stock, 99);
    }
  }
  await cart.save();

  const data = await buildCart(req.user);
  res.json({
    success: true,
    message: 'Cart updated',
    data: serializeCart(data),
  });
});

const removeCartItem = asyncHandler(async (req, res) => {
  const cart = await Cart.findOne({ user: req.user._id });
  if (!cart) throw new ApiError(404, 'Cart is empty');
  cart.items = cart.items.filter((i) => String(i.product) !== req.params.productId);
  await cart.save();
  const data = await buildCart(req.user);
  res.json({
    success: true,
    message: 'Item removed',
    data: serializeCart(data),
  });
});

const clearCart = asyncHandler(async (req, res) => {
  const cart = await Cart.findOne({ user: req.user._id });
  if (cart) {
    cart.items = [];
    cart.coupon = null;
    await cart.save();
  }
  const data = await buildCart(req.user);
  res.json({ success: true, message: 'Cart cleared', data: serializeCart(data) });
});

const applyCoupon = asyncHandler(async (req, res) => {
  const data = await buildCart(req.user);
  if (data.items.length === 0) throw new ApiError(400, 'Your cart is empty');

  const coupon = await validateCoupon(req.body.code, data.totals.subtotal, req.user);
  const cart = await Cart.findOne({ user: req.user._id });
  cart.coupon = coupon._id;
  await cart.save();

  const updated = await buildCart(req.user);
  res.json({
    success: true,
    message: `Coupon ${coupon.code} applied`,
    data: serializeCart(updated),
  });
});

const removeCoupon = asyncHandler(async (req, res) => {
  const cart = await Cart.findOne({ user: req.user._id });
  if (cart) {
    cart.coupon = null;
    await cart.save();
  }
  const data = await buildCart(req.user);
  res.json({
    success: true,
    message: 'Coupon removed',
    data: serializeCart(data),
  });
});

module.exports = {
  getCart,
  addToCart,
  updateCartItem,
  removeCartItem,
  clearCart,
  applyCoupon,
  removeCoupon,
};
