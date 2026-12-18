const express = require('express');
const c = require('../controllers/contactController');
const v = require('../validators/miscValidators');
const validate = require('../middleware/validate');
const { protect, authorize } = require('../middleware/auth');

const router = express.Router();

router.post('/', v.contact, validate, c.submitContact);
router.get('/', protect, authorize('admin', 'super_admin'), c.adminListMessages);
router.put('/:id/read', protect, authorize('admin', 'super_admin'), c.markMessageRead);

module.exports = router;
