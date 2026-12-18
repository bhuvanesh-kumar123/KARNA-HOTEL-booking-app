const { defineModel, F } = require('../lib/mysqlOdm');

const Coupon = defineModel({
  name: 'Coupon',
  table: 'coupons',
  fields: {
    _id: F.id(),
    code: F.string('code', null),
    description: F.string('description', ''),
    type: F.string('type', 'flat'),
    value: F.number('value', 0),
    minOrder: F.number('min_order', 0),
    maxDiscount: F.number('max_discount', null),
    startsAt: F.date('starts_at', () => new Date()),
    expiresAt: F.date('expires_at', null),
    usageLimit: F.number('usage_limit', 0),
    usedCount: F.number('used_count', 0),
    perUserLimit: F.number('per_user_limit', 1),
    isActive: F.boolean('is_active', true),
    createdAt: F.date('created_at', null),
    updatedAt: F.date('updated_at', null),
  },
});

module.exports = Coupon;
