const Razorpay = require('razorpay');
const env = require('../config/env');
const ApiError = require('./ApiError');

let instance = null;

const getRazorpay = () => {
  if (!env.razorpayEnabled) {
    throw new ApiError(
      503,
      'Online payments are not configured. Please choose Cash on Delivery or contact support.'
    );
  }
  if (!instance) {
    instance = new Razorpay({
      key_id: env.razorpay.keyId,
      key_secret: env.razorpay.keySecret,
    });
  }
  return instance;
};

module.exports = { getRazorpay };
