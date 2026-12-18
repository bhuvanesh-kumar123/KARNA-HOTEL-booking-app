const express = require('express');
const c = require('../controllers/couponController');
const v = require('../validators/miscValidators');
const validate = require('../middleware/validate');
const { protect, authorize } = require('../middleware/auth');

const router = express.Router();

router.get('/public', c.listPublicCoupons);
router.post('/validate', protect, c.validateCode);

router.use(protect, authorize('admin', 'super_admin'));
router.get('/', c.adminList);
router.post('/', v.createCoupon, validate, c.createCoupon);
router.put('/:id', c.updateCoupon);
router.delete('/:id', c.deleteCoupon);

module.exports = router;
