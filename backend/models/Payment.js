const { defineModel, F } = require('../lib/mysqlOdm');

const Payment = defineModel({
  name: 'Payment',
  table: 'payments',
  fields: {
    _id: F.id(),
    order: F.ref('order_id', 'Order'),
    user: F.ref('user_id', 'User'),
    provider: F.string('provider', 'cod'),
    amount: F.number('amount', 0),
    currency: F.string('currency', 'INR'),
    status: F.string('status', 'created'),
    method: F.string('method', ''),
    razorpayOrderId: F.string('razorpay_order_id', ''),
    razorpayPaymentId: F.string('razorpay_payment_id', ''),
    razorpaySignature: F.string('razorpay_signature', ''),
    failureReason: F.string('failure_reason', ''),
    paidAt: F.date('paid_at', null),
    refundedAt: F.date('refunded_at', null),
    refundAmount: F.number('refund_amount', 0),
    createdAt: F.date('created_at', null),
    updatedAt: F.date('updated_at', null),
  },
});

module.exports = Payment;
