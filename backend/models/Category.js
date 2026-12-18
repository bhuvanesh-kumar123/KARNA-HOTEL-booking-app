const { defineModel, F } = require('../lib/mysqlOdm');

const Category = defineModel({
  name: 'Category',
  table: 'categories',
  fields: {
    _id: F.id(),
    name: F.string('name', null),
    slug: F.string('slug', null),
    type: F.string('type', 'both'),
    description: F.string('description', ''),
    image: F.string('image', ''),
    sortOrder: F.number('sort_order', 0),
    isActive: F.boolean('is_active', true),
    createdAt: F.date('created_at', null),
    updatedAt: F.date('updated_at', null),
  },
});

module.exports = Category;
