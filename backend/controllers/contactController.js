const ContactMessage = require('../models/ContactMessage');
const User = require('../models/User');
const asyncHandler = require('../utils/asyncHandler');
const ApiError = require('../utils/ApiError');
const { notify } = require('../services/notificationService');

const submitContact = asyncHandler(async (req, res) => {
  const message = await ContactMessage.create(req.body);

  const admins = await User.find({ role: { $in: ['admin', 'super_admin'] } }).select('_id');
  await Promise.all(
    admins.map((admin) =>
      notify({
        userId: admin._id,
        title: 'New contact message',
        message: `${message.name}: ${message.subject}`,
        type: 'system',
      })
    )
  );

  res.status(201).json({
    success: true,
    message: 'Thank you for contacting us. Our team will respond shortly.',
    data: { message },
  });
});

const adminListMessages = asyncHandler(async (req, res) => {
  const messages = await ContactMessage.find().sort('-createdAt');
  res.json({ success: true, data: { messages } });
});

const markMessageRead = asyncHandler(async (req, res) => {
  const message = await ContactMessage.findByIdAndUpdate(req.params.id, { isRead: true }, { new: true });
  if (!message) throw new ApiError(404, 'Message not found');
  res.json({ success: true, data: { message } });
});

module.exports = { submitContact, adminListMessages, markMessageRead };
