const Order = require('../models/Order');
const Product = require('../models/Product');
const Inventory = require('../models/Inventory');
const Coupon = require('../models/Coupon');
const Cart = require('../models/Cart');
const Payment = require('../models/Payment');
const ApiError = require('../utils/ApiError');
const { generateOrderNumber } = require('../utils/helpers');
const { buildCart } = require('./cartService');
const { validateCoupon } = require('./pricingService');
const { notify } = require('./notificationService');

/**
 * Creates an order from the user's persisted cart. All prices and totals are
 * recalculated server-side; the client cannot inject money values.
 */
const createOrder = async (user, payload) => {
  const { items, totals, settings, cart } = await buildCart(user);

  if (items.length === 0) throw new ApiError(400, 'Your cart is empty');
  if (settings && totals.subtotal < settings.minOrder) {
    throw new ApiError(400, `Minimum order value is ₹${settings.minOrder}`);
  }

  // A coupon may have expired, been deactivated, or hit its limit since it was
  // applied, so re-validate it against the final totals before charging.
  if (cart.coupon) {
    await validateCoupon(cart.coupon.code, totals.subtotal, user);
  }

  // Verify live stock before committing.
  for (const item of items) {
    if (!item.product.isAvailable) {
      throw new ApiError(400, `${item.product.name} is no longer available`);
    }
    if (item.product.stock < item.quantity) {
      throw new ApiError(400, `Only ${item.product.stock} left of ${item.product.name}`);
    }
  }

  const maxPrep = Math.max(...items.map((i) => i.product.preparationTime || 20), 20);
  const estimatedDelivery = new Date(Date.now() + (maxPrep + 20) * 60 * 1000);

  // Reserve stock atomically so two concurrent checkouts cannot oversell.
  const reserved = [];
  const restoreStock = async () => {
    await Promise.all(
      reserved.map(async (item) => {
        await Product.updateOne({ _id: item.product._id }, { $inc: { stock: item.quantity } });
        await Inventory.findOneAndUpdate(
          { product: item.product._id },
          { $inc: { quantity: item.quantity } }
        );
      })
    );
  };

  let couponIncremented = false;
  const releaseCoupon = async () => {
    if (!couponIncremented) return;
    await Coupon.updateOne({ _id: cart.coupon._id }, { $inc: { usedCount: -1 } });
  };

  try {
    for (const item of items) {
      const product = await Product.findOneAndUpdate(
        { _id: item.product._id, isAvailable: true, stock: { $gte: item.quantity } },
        { $inc: { stock: -item.quantity } },
        { new: true }
      );
      if (!product) {
        throw new ApiError(409, `${item.product.name} just sold out. Please update your cart.`);
      }

      const inventory = await Inventory.findOneAndUpdate(
        { product: item.product._id, quantity: { $gte: item.quantity } },
        { $inc: { quantity: -item.quantity } },
        { new: true }
      );
      if (!inventory) {
        // Undo this product's decrement now; the outer catch handles the rest.
        await Product.updateOne({ _id: item.product._id }, { $inc: { stock: item.quantity } });
        throw new ApiError(409, `${item.product.name} is out of stock. Please update your cart.`);
      }
      reserved.push(item);
    }

    if (cart.coupon) {
      // Guarded increment: never exceed the coupon's usage limit under races.
      const filter = { _id: cart.coupon._id };
      if (cart.coupon.usageLimit > 0) filter.usedCount = { $lt: cart.coupon.usageLimit };
      const updated = await Coupon.updateOne(filter, { $inc: { usedCount: 1 } });
      if (!updated.matchedCount) {
        throw new ApiError(409, 'This coupon just reached its usage limit. Remove it and try again.');
      }
      couponIncremented = true;
    }
  } catch (err) {
    await restoreStock();
    await releaseCoupon();
    throw err;
  }

  let order;
  try {
    order = await Order.create({
      orderNumber: await generateOrderNumber(),
      user: user._id,
      items: items.map((item) => ({
        product: item.product._id,
        name: item.product.name,
        image: item.product.image,
        price: item.unitPrice,
        quantity: item.quantity,
        isVeg: item.product.isVeg,
      })),
      subtotal: totals.subtotal,
      tax: totals.tax,
      deliveryFee: totals.deliveryFee,
      discount: totals.discount,
      total: totals.total,
      couponCode: cart.coupon ? cart.coupon.code : '',
      paymentMethod: payload.paymentMethod,
      paymentStatus: 'pending',
      shippingAddress: payload.shippingAddress,
      contactName: payload.contactName,
      contactPhone: payload.contactPhone,
      specialInstructions: payload.specialInstructions || '',
      status: 'placed',
      statusHistory: [
        { status: 'placed', note: 'Order placed', changedBy: user._id, at: new Date() },
      ],
      estimatedDelivery,
    });
  } catch (err) {
    // The order was not persisted, so release everything reserved above.
    await restoreStock();
    await releaseCoupon();
    throw err;
  }

  // Clear the cart now that the order owns the line items.
  await Cart.updateOne({ user: user._id }, { $set: { items: [], coupon: null } });

  await notify({
    userId: user._id,
    title: 'Order placed',
    message: `Your order ${order.orderNumber} has been placed. Total ₹${order.total}.`,
    type: 'order',
    link: `/orders/${order._id}`,
  });

  return order;
};

const STATUS_FLOW = [
  'placed',
  'confirmed',
  'preparing',
  'ready',
  'out_for_delivery',
  'delivered',
];
const ALL_STATUSES = [...STATUS_FLOW, 'cancelled'];

const changeStatus = async (order, status, changedBy, note = '') => {
  if (!ALL_STATUSES.includes(status)) throw new ApiError(400, 'Invalid order status');
  if (order.status === status) throw new ApiError(400, `Order is already ${status}`);
  if (order.status === 'delivered' || order.status === 'cancelled') {
    throw new ApiError(400, `Cannot update a ${order.status} order`);
  }

  order.status = status;
  if (status === 'delivered') {
    order.deliveredAt = new Date();
    // Cash is collected on delivery; online payments keep their verified state.
    if (order.paymentMethod === 'cod' && order.paymentStatus !== 'paid') {
      order.paymentStatus = 'paid';
      await Payment.findOneAndUpdate(
        { order: order._id, provider: 'cod' },
        {
          $set: { status: 'paid', paidAt: new Date(), method: 'cod' },
          $setOnInsert: {
            order: order._id,
            user: order.user,
            provider: 'cod',
            amount: order.total,
            currency: 'INR',
          },
        },
        { upsert: true, new: true, setDefaultsOnInsert: true }
      );
    }
  }
  if (status === 'cancelled') {
    order.cancelledAt = new Date();
    order.cancelReason = note || 'Cancelled';
    // Restock items.
    await Promise.all(
      order.items.map(async (item) => {
        await Product.updateOne({ _id: item.product }, { $inc: { stock: item.quantity } });
        await Inventory.findOneAndUpdate(
          { product: item.product },
          { $inc: { quantity: item.quantity } }
        );
      })
    );
  }
  order.statusHistory.push({ status, note, changedBy: changedBy._id, at: new Date() });
  await order.save();

  await notify({
    userId: order.user,
    title: `Order ${status.replace(/_/g, ' ')}`,
    message: `Order ${order.orderNumber} is now ${status.replace(/_/g, ' ')}.`,
    type: 'order',
    link: `/orders/${order._id}`,
  });

  return order;
};

module.exports = { createOrder, changeStatus, STATUS_FLOW, ALL_STATUSES };
