const { body } = require('express-validator');

// Form inputs send '' for "no value". Treat that as null so optional numeric
// fields don't fail validation with an opaque message.
const emptyToNull = (value) => (typeof value === 'string' && value.trim() === '' ? null : value);

const createCoupon = [
  body('code').trim().isLength({ min: 3, max: 20 }).withMessage('Code must be 3–20 characters'),
  body('type').isIn(['percentage', 'flat']).withMessage('Type must be percentage or flat'),
  body('value').isFloat({ min: 1 }).withMessage('Value is required'),
  body('minOrder').optional().isFloat({ min: 0 }),
  body('maxDiscount').customSanitizer(emptyToNull).optional({ nullable: true }).isFloat({ min: 0 }),
  body('expiresAt').isISO8601().withMessage('Valid expiry date is required'),
  body('usageLimit').optional().isInt({ min: 0 }),
  body('perUserLimit').optional().isInt({ min: 1 }),
  body('isActive').optional().isBoolean(),
  body('description').optional().trim().isLength({ max: 200 }),
];

const review = [
  body('product').isMongoId().withMessage('Valid product is required'),
  body('rating').isInt({ min: 1, max: 5 }).withMessage('Rating must be 1–5'),
  body('comment').trim().isLength({ min: 3, max: 1000 }).withMessage('Comment is required'),
  body('title').optional().trim().isLength({ max: 100 }),
  body('order').optional({ nullable: true }).isMongoId(),
];

const reservation = [
  body('name').trim().isLength({ min: 2, max: 60 }).withMessage('Name is required'),
  body('email').isEmail().withMessage('Valid email is required').normalizeEmail(),
  body('phone').matches(/^[0-9]{10}$/).withMessage('Phone must be 10 digits'),
  body('date').matches(/^\d{4}-\d{2}-\d{2}$/).withMessage('Date must be YYYY-MM-DD'),
  body('time').matches(/^([01]\d|2[0-3]):[0-5][0-9]$/).withMessage('Time must be HH:mm'),
  body('guests').isInt({ min: 1, max: 30 }).withMessage('Guests must be 1–30'),
  body('notes').optional().isLength({ max: 500 }),
];

const contact = [
  body('name').trim().isLength({ min: 2, max: 60 }).withMessage('Name is required'),
  body('email').isEmail().withMessage('Valid email is required').normalizeEmail(),
  body('subject').trim().isLength({ min: 3, max: 120 }).withMessage('Subject is required'),
  body('message').trim().isLength({ min: 5, max: 2000 }).withMessage('Message is required'),
  // `optional()` alone still rejects an empty string, but the public form
  // submits `phone: ''` when guests leave it blank.
  body('phone')
    .custom((value) => value === undefined || value === '' || /^[0-9]{10}$/.test(value))
    .withMessage('Phone must be 10 digits'),
];

const staff = [
  body('name').trim().isLength({ min: 2, max: 60 }).withMessage('Name is required'),
  body('email').isEmail().withMessage('Valid email is required').normalizeEmail(),
  body('phone').matches(/^[0-9]{10}$/).withMessage('Phone must be 10 digits'),
  body('password').isLength({ min: 8 }).withMessage('Password must be at least 8 characters'),
  body('role').isIn(['kitchen_staff', 'admin', 'super_admin']).withMessage('Invalid role'),
];

module.exports = { createCoupon, review, reservation, contact, staff };
