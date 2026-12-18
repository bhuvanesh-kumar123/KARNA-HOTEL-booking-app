const express = require('express');
const c = require('../controllers/reviewController');
const v = require('../validators/miscValidators');
const validate = require('../middleware/validate');
const { protect, authorize } = require('../middleware/auth');

const router = express.Router();

router.post('/', protect, v.review, validate, c.createReview);
router.get('/my', protect, c.myReviews);
router.get('/featured', c.featuredReviews);

router.get('/', protect, authorize('admin', 'super_admin'), c.adminList);
router.put('/:id/status', protect, authorize('admin', 'super_admin'), c.updateStatus);
router.delete('/:id', protect, authorize('admin', 'super_admin'), c.deleteReview);

module.exports = router;
