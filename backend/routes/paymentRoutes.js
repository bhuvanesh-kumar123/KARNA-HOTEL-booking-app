const express = require('express');
const c = require('../controllers/paymentController');
const { protect } = require('../middleware/auth');

const router = express.Router();

router.use(protect);

router.post('/create-order', c.createPaymentOrder);
router.post('/verify', c.verifyPayment);
router.post('/cod', c.confirmCod);
router.get('/my', c.myPayments);

module.exports = router;
