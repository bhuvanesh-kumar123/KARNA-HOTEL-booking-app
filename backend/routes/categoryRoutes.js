const express = require('express');
const c = require('../controllers/categoryController');
const v = require('../validators/productValidators');
const validate = require('../middleware/validate');
const { protect, authorize, optionalAuth } = require('../middleware/auth');

const router = express.Router();

router.get('/', optionalAuth, c.listCategories);
router.get('/:slug', c.getCategory);

router.post('/', protect, authorize('admin', 'super_admin'), v.createCategory, validate, c.createCategory);
router.put('/:id', protect, authorize('admin', 'super_admin'), c.updateCategory);
router.delete('/:id', protect, authorize('admin', 'super_admin'), c.deleteCategory);

module.exports = router;
