const { body } = require('express-validator');

// Form inputs send '' for "no value". Treat that as null so optional numeric
// fields (discount price, max discount, ...) don't fail validation.
const emptyToNull = (value) => (typeof value === 'string' && value.trim() === '' ? null : value);

const createProduct = [
  body('name').trim().isLength({ min: 2, max: 100 }).withMessage('Name is required'),
  body('description').trim().isLength({ min: 10, max: 1000 }).withMessage('Description is required'),
  body('price').isFloat({ min: 0 }).withMessage('Price must be a positive number'),
  body('discountPrice')
    .customSanitizer(emptyToNull)
    .optional({ nullable: true })
    .isFloat({ min: 0 })
    .withMessage('Discount price must be positive')
    .bail()
    .custom((value, { req }) => value == null || Number(value) < Number(req.body.price))
    .withMessage('Discount price must be lower than the regular price'),
  body('isVeg').isBoolean().withMessage('Veg classification is required'),
  body('category').isMongoId().withMessage('Valid category is required'),
  body('preparationTime').optional().isInt({ min: 1, max: 240 }),
  body('stock').optional().isInt({ min: 0 }),
  body('isAvailable').optional().isBoolean(),
  body('isBestseller').optional().isBoolean(),
  body('tags').optional().isArray(),
  body('image').optional().isString(),
];

const updateProduct = [
  body('name').optional().trim().isLength({ min: 2, max: 100 }),
  body('description').optional().trim().isLength({ min: 10, max: 1000 }),
  body('price').optional().isFloat({ min: 0 }),
  body('discountPrice').customSanitizer(emptyToNull).optional({ nullable: true }).isFloat({ min: 0 }),
  body('isVeg').optional().isBoolean(),
  body('category').optional().isMongoId(),
  body('preparationTime').optional().isInt({ min: 1, max: 240 }),
  body('stock').optional().isInt({ min: 0 }),
  body('isAvailable').optional().isBoolean(),
  body('isBestseller').optional().isBoolean(),
  body('tags').optional().isArray(),
  body('image').optional().isString(),
];

const createCategory = [
  body('name').trim().isLength({ min: 2, max: 60 }).withMessage('Name is required'),
  body('type').optional().isIn(['veg', 'non_veg', 'both']),
  body('description').optional().trim().isLength({ max: 300 }),
  body('image').optional().isString(),
  body('sortOrder').optional().isInt(),
];

module.exports = { createProduct, updateProduct, createCategory };
