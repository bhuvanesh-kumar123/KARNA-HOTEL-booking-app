const express = require('express');
const c = require('../controllers/orderController');
const v = require('../validators/orderValidators');
const validate = require('../middleware/validate');
const { protect } = require('../middleware/auth');

const router = express.Router();

router.use(protect);

router.post('/', v.createOrder, validate, c.placeOrder);
router.get('/my', c.myOrders);
router.get('/:id', c.getOrder);
router.get('/:id/track', c.trackOrder);
router.put('/:id/cancel', c.cancelOrder);

module.exports = router;
