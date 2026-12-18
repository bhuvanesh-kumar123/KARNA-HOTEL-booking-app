const express = require('express');
const c = require('../controllers/userController');
const v = require('../validators/userValidators');
const validate = require('../middleware/validate');
const { protect } = require('../middleware/auth');

const router = express.Router();

router.use(protect);

router.get('/profile', c.getProfile);
router.put('/profile', v.updateProfile, validate, c.updateProfile);

router.get('/addresses', c.getAddresses);
router.post('/addresses', v.address, validate, c.addAddress);
router.put('/addresses/:id', v.updateAddress, validate, c.updateAddress);
router.delete('/addresses/:id', c.deleteAddress);

module.exports = router;
