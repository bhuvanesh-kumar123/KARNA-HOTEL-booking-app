const { defineModel, F } = require('../lib/mysqlOdm');

const Product = defineModel({
  name: 'Product',
  table: 'products',
  textSearch: ['name', 'description'],
  fields: {
    _id: F.id(),
    name: F.string('name', null),
    slug: F.string('slug', null),
    description: F.string('description', null),
    price: F.number('price', 0),
    discountPrice: F.number('discount_price', null),
    image: F.string('image', ''),
    gallery: F.json('gallery', () => []),
    isVeg: F.boolean('is_veg', false),
    category: F.ref('category_id', 'Category'),
    isAvailable: F.boolean('is_available', true),
    preparationTime: F.number('preparation_time', 20),
    isBestseller: F.boolean('is_bestseller', false),
    stock: F.number('stock', 100),
    ratingAverage: F.number('rating_average', 0),
    ratingCount: F.number('rating_count', 0),
    tags: F.json('tags', () => []),
    calories: F.number('calories', null),
    createdAt: F.date('created_at', null),
    updatedAt: F.date('updated_at', null),
  },
  virtuals: {
    effectivePrice: (doc) => (doc.discountPrice != null ? doc.discountPrice : doc.price),
  },
});

module.exports = Product;
