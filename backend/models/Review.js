const { defineModel, F } = require('../lib/mysqlOdm');
const Product = require('./Product');

const Review = defineModel({
  name: 'Review',
  table: 'reviews',
  fields: {
    _id: F.id(),
    user: F.ref('user_id', 'User'),
    product: F.ref('product_id', 'Product'),
    order: F.ref('order_id', 'Order'),
    rating: F.number('rating', 0),
    title: F.string('title', ''),
    comment: F.string('comment', null),
    status: F.string('status', 'approved'),
    createdAt: F.date('created_at', null),
    updatedAt: F.date('updated_at', null),
  },
  statics: {
    async recalculateProductRating(productId) {
      const stats = await this.aggregate([
        { $match: { product: productId, status: 'approved' } },
        { $group: { _id: '$product', avg: { $avg: '$rating' }, count: { $sum: 1 } } },
      ]);
      if (stats.length) {
        await Product.findByIdAndUpdate(productId, {
          ratingAverage: Math.round(stats[0].avg * 10) / 10,
          ratingCount: stats[0].count,
        });
      } else {
        await Product.findByIdAndUpdate(productId, { ratingAverage: 0, ratingCount: 0 });
      }
    },
  },
});

module.exports = Review;
