const express = require('express');
const c = require('../controllers/reservationController');
const v = require('../validators/miscValidators');
const validate = require('../middleware/validate');
const { protect, optionalAuth, authorize } = require('../middleware/auth');

const router = express.Router();

router.get('/availability', c.getAvailability);
router.post('/', optionalAuth, v.reservation, validate, c.createReservation);

router.get('/my', protect, c.myReservations);
router.put('/:id/cancel', protect, c.cancelMyReservation);

router.get('/', protect, authorize('admin', 'super_admin'), c.adminList);
router.put('/:id/status', protect, authorize('admin', 'super_admin'), c.updateStatus);

module.exports = router;
