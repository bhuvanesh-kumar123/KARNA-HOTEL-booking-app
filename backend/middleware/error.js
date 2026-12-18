const env = require('../config/env');
const ApiError = require('../utils/ApiError');

const notFound = (req, res, next) => {
  next(new ApiError(404, `Route not found: ${req.method} ${req.originalUrl}`));
};

// eslint-disable-next-line no-unused-vars
const errorHandler = (err, req, res, next) => {
  let statusCode = err.statusCode || 500;
  let message = err.message || 'Internal server error';
  let errors = err.errors;

  // Model validation
  if (err.name === 'ValidationError') {
    statusCode = 400;
    message = 'Validation failed';
    errors = Object.values(err.errors).map((e) => ({ field: e.path, message: e.message }));
  }

  // Duplicate key (MySQL / MariaDB unique constraint)
  if (err.code === 'ER_DUP_ENTRY' || err.errno === 1062) {
    statusCode = 409;
    const keys = {
      uq_users_email: 'email',
      uq_categories_slug: 'slug',
      uq_products_slug: 'slug',
      uq_carts_user: 'user',
      uq_orders_number: 'order number',
      uq_coupons_code: 'code',
      uq_reviews_user_product: 'review',
      uq_inventory_product: 'product',
    };
    const field = Object.keys(keys).find((key) => String(err.message).includes(key));
    const label = (field && keys[field]) || 'value';
    message = `A record with that ${label} already exists`;
    errors = [{ field: label, message }];
  }

  // Invalid or oversized values rejected by MySQL
  if (
    ['ER_DATA_TOO_LONG', 'ER_TRUNCATED_WRONG_VALUE', 'ER_TRUNCATED_WRONG_VALUE_FOR_FIELD', 'ER_BAD_NULL_ERROR', 'ER_WRONG_VALUE'].includes(
      err.code
    ) ||
    err.errno === 1265 ||
    err.errno === 1292 ||
    err.errno === 1364 ||
    err.errno === 1406
  ) {
    statusCode = 400;
    message = 'One or more values are invalid or too long';
  }

  // Invalid id value
  if (err.name === 'CastError') {
    statusCode = 400;
    message = `Invalid value for ${err.path}`;
  }

  // JWT
  if (err.name === 'JsonWebTokenError') {
    statusCode = 401;
    message = 'Invalid authentication token';
  }
  if (err.name === 'TokenExpiredError') {
    statusCode = 401;
    message = 'Session expired, please log in again';
  }

  if (statusCode >= 500 && !env.isProd) {
    // eslint-disable-next-line no-console
    console.error('[error]', err);
  }

  res.status(statusCode).json({
    success: false,
    message,
    ...(errors ? { errors } : {}),
    ...(env.isProd ? {} : { stack: err.stack }),
  });
};

module.exports = { notFound, errorHandler };
