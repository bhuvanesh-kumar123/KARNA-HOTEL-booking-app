const express = require('express');
const c = require('../controllers/adminController');

const router = express.Router();

// Public restaurant settings (hours, contact, delivery terms, etc.)
router.get('/', c.getSettings);

module.exports = router;
