const { body } = require('express-validator');

const addToCart = [
  body('productId').isMongoId().withMessage('Valid product is required'),
  body('quantity').optional().isInt({ min: 1, max: 99 }).withMessage('Quantity must be 1–99'),
];

const updateCartItem = [
  body('quantity').isInt({ min: 0, max: 99 }).withMessage('Quantity must be 0–99'),
];

const applyCoupon = [body('code').trim().notEmpty().withMessage('Coupon code is required')];

module.exports = { addToCart, updateCartItem, applyCoupon };
