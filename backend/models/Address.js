const { defineModel, F } = require('../lib/mysqlOdm');

const Address = defineModel({
  name: 'Address',
  table: 'addresses',
  fields: {
    _id: F.id(),
    user: F.ref('user_id', 'User'),
    label: F.string('label', 'Home'),
    line1: F.string('line1', null),
    line2: F.string('line2', ''),
    city: F.string('city', null),
    state: F.string('state', null),
    pincode: F.string('pincode', null),
    landmark: F.string('landmark', ''),
    isDefault: F.boolean('is_default', false),
    createdAt: F.date('created_at', null),
    updatedAt: F.date('updated_at', null),
  },
});

module.exports = Address;
