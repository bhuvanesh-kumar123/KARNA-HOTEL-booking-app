const { defineModel, F } = require('../lib/mysqlOdm');

const ORDER_STATUSES = [
  'placed',
  'confirmed',
  'preparing',
  'ready',
  'out_for_delivery',
  'delivered',
  'cancelled',
];

const Order = defineModel({
  name: 'Order',
  table: 'orders',
  fields: {
    _id: F.id(),
    orderNumber: F.string('order_number', null),
    user: F.ref('user_id', 'User'),
    items: F.json('items', () => [], { product: { ref: 'Product' } }),
    subtotal: F.number('subtotal', 0),
    tax: F.number('tax', 0),
    deliveryFee: F.number('delivery_fee', 0),
    discount: F.number('discount', 0),
    total: F.number('total', 0),
    couponCode: F.string('coupon_code', ''),
    status: F.string('status', 'placed'),
    paymentMethod: F.string('payment_method', 'cod'),
    paymentStatus: F.string('payment_status', 'pending'),
    shippingAddress: F.json('shipping_address', null),
    contactName: F.string('contact_name', null),
    contactPhone: F.string('contact_phone', null),
    specialInstructions: F.string('special_instructions', ''),
    statusHistory: F.json('status_history', () => [], { changedBy: { ref: 'User' } }),
    estimatedDelivery: F.date('estimated_delivery', null),
    deliveredAt: F.date('delivered_at', null),
    cancelledAt: F.date('cancelled_at', null),
    cancelReason: F.string('cancel_reason', ''),
    createdAt: F.date('created_at', null),
    updatedAt: F.date('updated_at', null),
  },
});

module.exports = Order;
module.exports.ORDER_STATUSES = ORDER_STATUSES;
