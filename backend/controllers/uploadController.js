const fs = require('fs');
const env = require('../config/env');
const cloudinary = require('../config/cloudinary');
const ApiError = require('../utils/ApiError');
const asyncHandler = require('../utils/asyncHandler');

const uploadImage = asyncHandler(async (req, res) => {
  if (!req.file) throw new ApiError(400, 'No image file uploaded');

  let url;
  if (env.cloudinaryEnabled) {
    const result = await cloudinary.uploader.upload(req.file.path, {
      folder: 'karna-hotel',
      resource_type: 'image',
    });
    url = result.secure_url;
    fs.unlink(req.file.path, () => {});
  } else {
    url = `${req.protocol}://${req.get('host')}/uploads/${req.file.filename}`;
  }

  res.status(201).json({ success: true, message: 'Image uploaded', data: { url } });
});

module.exports = { uploadImage };
