const { defineModel, F } = require('../lib/mysqlOdm');

const Cart = defineModel({
  name: 'Cart',
  table: 'carts',
  fields: {
    _id: F.id(),
    user: F.ref('user_id', 'User'),
    items: F.json('items', () => [], { product: { ref: 'Product' } }),
    coupon: F.ref('coupon_id', 'Coupon'),
    expiresAt: F.date('expires_at', () => new Date(Date.now() + 30 * 24 * 60 * 60 * 1000)),
    createdAt: F.date('created_at', null),
    updatedAt: F.date('updated_at', null),
  },
});

module.exports = Cart;
