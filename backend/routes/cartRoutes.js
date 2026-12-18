const express = require('express');
const c = require('../controllers/cartController');
const v = require('../validators/cartValidators');
const validate = require('../middleware/validate');
const { protect } = require('../middleware/auth');

const router = express.Router();

router.use(protect);

router.get('/', c.getCart);
router.post('/', v.addToCart, validate, c.addToCart);
router.delete('/', c.clearCart);
router.post('/coupon', v.applyCoupon, validate, c.applyCoupon);
router.delete('/coupon', c.removeCoupon);
router.put('/:productId', v.updateCartItem, validate, c.updateCartItem);
router.delete('/:productId', c.removeCartItem);

module.exports = router;
