const express = require('express');
const c = require('../controllers/productController');
const reviewController = require('../controllers/reviewController');
const v = require('../validators/productValidators');
const validate = require('../middleware/validate');
const { protect, authorize } = require('../middleware/auth');

const router = express.Router();

router.get('/', c.listProducts);
router.get('/featured', c.getFeatured);
router.get('/:identifier', c.getProduct);
router.get('/:id/reviews', reviewController.productReviews);

// Admin-only mutations
router.post('/', protect, authorize('admin', 'super_admin'), v.createProduct, validate, c.createProduct);
router.put('/:id', protect, authorize('admin', 'super_admin'), v.updateProduct, validate, c.updateProduct);
router.delete('/:id', protect, authorize('admin', 'super_admin'), c.deleteProduct);

module.exports = router;
