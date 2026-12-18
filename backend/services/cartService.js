const Cart = require('../models/Cart');
const Product = require('../models/Product');
const { calculateTotals, getSettings } = require('./pricingService');

/**
 * Loads the user's cart, hydrates product data, drops stale/unavailable items
 * and returns server-calculated totals.
 */
const buildCart = async (user) => {
  let cart = await Cart.findOne({ user: user._id }).populate('coupon');
  if (!cart) cart = await Cart.create({ user: user._id });

  await cart.populate('items.product');

  const validItems = cart.items.filter(
    (item) => item.product && item.product.isAvailable && item.product.stock > 0
  );
  const changed = validItems.length !== cart.items.length;
  if (changed) {
    cart.items = validItems.map((i) => ({ product: i.product._id, quantity: i.quantity }));
    await cart.save();
    await cart.populate('items.product');
  }

  const settings = await getSettings();
  const items = cart.items.map((item) => {
    const product = item.product;
    const unitPrice = product.discountPrice != null ? product.discountPrice : product.price;
    return {
      product: product.toJSON(),
      quantity: item.quantity,
      unitPrice,
      lineTotal: Math.round(unitPrice * item.quantity * 100) / 100,
    };
  });

  const totals = calculateTotals(items, cart.coupon, settings);
  const itemCount = items.reduce((sum, i) => sum + i.quantity, 0);

  return { cart, items, totals, itemCount, settings };
};

const addItem = async (user, productId, quantity = 1) => {
  const product = await Product.findById(productId);
  if (!product) {
    const err = new Error('Food item not found');
    err.statusCode = 404;
    throw err;
  }
  if (!product.isAvailable) {
    const err = new Error('This item is currently unavailable');
    err.statusCode = 400;
    throw err;
  }
  if (product.stock <= 0) {
    const err = new Error('This item is out of stock');
    err.statusCode = 400;
    throw err;
  }

  let cart = await Cart.findOne({ user: user._id });
  if (!cart) cart = new Cart({ user: user._id, items: [] });

  const existing = cart.items.find((i) => String(i.product) === String(productId));
  if (existing) {
    existing.quantity = Math.min(existing.quantity + quantity, product.stock, 99);
  } else {
    cart.items.push({ product: productId, quantity: Math.min(quantity, product.stock, 99) });
  }
  cart.expiresAt = new Date(Date.now() + 30 * 24 * 60 * 60 * 1000);
  await cart.save();
  return cart;
};

module.exports = { buildCart, addItem };
