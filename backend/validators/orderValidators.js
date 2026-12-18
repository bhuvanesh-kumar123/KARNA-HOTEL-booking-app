const { body } = require('express-validator');

const createOrder = [
  body('contactName').trim().isLength({ min: 2, max: 60 }).withMessage('Contact name is required'),
  body('contactPhone').matches(/^[0-9]{10}$/).withMessage('Contact phone must be 10 digits'),
  body('shippingAddress.line1').trim().notEmpty().withMessage('Delivery address is required'),
  body('shippingAddress.city').trim().notEmpty().withMessage('City is required'),
  body('shippingAddress.state').trim().notEmpty().withMessage('State is required'),
  body('shippingAddress.pincode').matches(/^[0-9]{6}$/).withMessage('Pincode must be 6 digits'),
  body('paymentMethod').isIn(['razorpay', 'cod']).withMessage('Invalid payment method'),
  body('specialInstructions').optional().isLength({ max: 500 }),
];

const updateStatus = [
  body('status')
    .isIn(['placed', 'confirmed', 'preparing', 'ready', 'out_for_delivery', 'delivered', 'cancelled'])
    .withMessage('Invalid order status'),
  body('note').optional().isLength({ max: 300 }),
];

module.exports = { createOrder, updateStatus };
