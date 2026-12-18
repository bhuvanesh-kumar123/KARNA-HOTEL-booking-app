const { body } = require('express-validator');

const updateProfile = [
  body('name').optional().trim().isLength({ min: 2, max: 60 }).withMessage('Name must be 2–60 characters'),
  body('phone').optional().matches(/^[0-9]{10}$/).withMessage('Phone must be 10 digits'),
  body('avatar').optional().isString(),
];

const address = [
  body('label').optional().trim().isLength({ max: 30 }),
  body('line1').trim().isLength({ min: 3, max: 120 }).withMessage('Address line 1 is required'),
  body('line2').optional().trim().isLength({ max: 120 }),
  body('city').trim().notEmpty().withMessage('City is required'),
  body('state').trim().notEmpty().withMessage('State is required'),
  body('pincode').matches(/^[0-9]{6}$/).withMessage('Pincode must be 6 digits'),
  body('landmark').optional().trim().isLength({ max: 120 }),
  body('isDefault').optional().isBoolean(),
];

// Partial update (e.g. toggling isDefault) — validate only the fields provided.
const updateAddress = [
  body('label').optional().trim().isLength({ max: 30 }),
  body('line1').optional().trim().isLength({ min: 3, max: 120 }).withMessage('Address line 1 must be at least 3 characters'),
  body('line2').optional().trim().isLength({ max: 120 }),
  body('city').optional().trim().notEmpty().withMessage('City cannot be empty'),
  body('state').optional().trim().notEmpty().withMessage('State cannot be empty'),
  body('pincode').optional().matches(/^[0-9]{6}$/).withMessage('Pincode must be 6 digits'),
  body('landmark').optional().trim().isLength({ max: 120 }),
  body('isDefault').optional().isBoolean(),
];

module.exports = { updateProfile, address, updateAddress };
