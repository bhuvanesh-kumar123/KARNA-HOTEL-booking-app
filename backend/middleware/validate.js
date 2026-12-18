const { validationResult } = require('express-validator');
const ApiError = require('../utils/ApiError');

// Collects express-validator errors into a single 400 response.
const validate = (req, res, next) => {
  const result = validationResult(req);
  if (result.isEmpty()) return next();
  const errors = result.array().map((e) => ({ field: e.path, message: e.msg }));
  return next(new ApiError(400, 'Validation failed', errors));
};

module.exports = validate;
