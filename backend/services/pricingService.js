const ApiError = require('../utils/ApiError');
const { round2 } = require('../utils/helpers');
const Coupon = require('../models/Coupon');
const Order = require('../models/Order');
const RestaurantSettings = require('../models/RestaurantSettings');

/**
 * Computes cart totals server-side. The client never determines money values.
 * @param {Array<{product: object, quantity: number}>} items hydrated cart items
 * @param {object|null} coupon coupon document
 * @param {object} settings restaurant settings
 */
const calculateTotals = (items, coupon, settings) => {
  const subtotal = round2(
    items.reduce((sum, item) => {
      const price = item.product.discountPrice != null ? item.product.discountPrice : item.product.price;
      return sum + price * item.quantity;
    }, 0)
  );

  const taxRate = settings ? settings.taxRate : 5;
  const tax = round2((subtotal * taxRate) / 100);

  let deliveryFee = 0;
  if (subtotal > 0) {
    const fee = settings ? settings.deliveryFee : 49;
    const freeAbove = settings ? settings.freeDeliveryAbove : 999;
    deliveryFee = subtotal >= freeAbove ? 0 : round2(fee);
  }

  let discount = 0;
  if (coupon) {
    if (coupon.type === 'percentage') {
      discount = round2((subtotal * coupon.value) / 100);
      if (coupon.maxDiscount != null) discount = Math.min(discount, coupon.maxDiscount);
    } else {
      discount = round2(coupon.value);
    }
    discount = Math.min(discount, subtotal);
  }

  const total = round2(Math.max(subtotal + tax + deliveryFee - discount, 0));

  return { subtotal, tax, deliveryFee, discount, total };
};

/**
 * Validates a coupon for a given subtotal and user, returning the coupon doc.
 * Throws ApiError with a helpful message when unusable.
 */
const validateCoupon = async (code, subtotal, user) => {
  const coupon = await Coupon.findOne({ code: String(code).toUpperCase().trim() });
  if (!coupon) throw new ApiError(404, 'Invalid coupon code');
  if (!coupon.isActive) throw new ApiError(400, 'This coupon is no longer active');

  const now = new Date();
  if (coupon.startsAt && now < coupon.startsAt) throw new ApiError(400, 'This coupon is not active yet');
  if (coupon.expiresAt && now > coupon.expiresAt) throw new ApiError(400, 'This coupon has expired');
  if (coupon.usageLimit > 0 && coupon.usedCount >= coupon.usageLimit) {
    throw new ApiError(400, 'This coupon has reached its usage limit');
  }
  if (subtotal < coupon.minOrder) {
    throw new ApiError(400, `Minimum order value for this coupon is ₹${coupon.minOrder}`);
  }

  if (user) {
    const used = await Order.countDocuments({
      user: user._id,
      couponCode: coupon.code,
      status: { $ne: 'cancelled' },
    });
    if (used >= coupon.perUserLimit) {
      throw new ApiError(400, 'You have already used this coupon the maximum number of times');
    }
  }

  return coupon;
};

const getSettings = () => RestaurantSettings.getSettings();

module.exports = { calculateTotals, validateCoupon, getSettings };
