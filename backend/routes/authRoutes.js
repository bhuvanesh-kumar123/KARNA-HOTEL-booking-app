const express = require('express');
const c = require('../controllers/authController');
const v = require('../validators/authValidators');
const validate = require('../middleware/validate');
const { protect } = require('../middleware/auth');
const { authLimiter } = require('../middleware/rateLimit');

const router = express.Router();

router.post('/register', authLimiter, v.register, validate, c.register);
router.post('/login', authLimiter, v.login, validate, c.login);
router.get('/me', protect, c.me);
router.post('/logout', protect, c.logout);
router.post('/forgot-password', authLimiter, v.forgotPassword, validate, c.forgotPassword);
router.post('/reset-password/:token', authLimiter, v.resetPassword, validate, c.resetPassword);
router.put('/change-password', protect, v.changePassword, validate, c.changePassword);

module.exports = router;
