const express = require('express');
const c = require('../controllers/uploadController');
const { protect, authorize } = require('../middleware/auth');
const { upload } = require('../middleware/upload');

const router = express.Router();

router.post(
  '/image',
  protect,
  authorize('admin', 'super_admin'),
  upload.single('image'),
  c.uploadImage
);

module.exports = router;
