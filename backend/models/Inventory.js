const { defineModel, F } = require('../lib/mysqlOdm');

const Inventory = defineModel({
  name: 'Inventory',
  table: 'inventory',
  fields: {
    _id: F.id(),
    product: F.ref('product_id', 'Product'),
    quantity: F.number('quantity', 0),
    lowStockThreshold: F.number('low_stock_threshold', 10),
    unit: F.string('unit', 'plates'),
    lastRestockedAt: F.date('last_restocked_at', null),
    createdAt: F.date('created_at', null),
    updatedAt: F.date('updated_at', null),
  },
});

module.exports = Inventory;
