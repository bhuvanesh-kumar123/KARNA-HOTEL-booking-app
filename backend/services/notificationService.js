const Notification = require('../models/Notification');

/**
 * Creates an in-app notification. Failures are swallowed so a notification
 * problem never breaks the main business operation.
 */
const notify = async ({ userId, title, message, type = 'system', link = '' }) => {
  try {
    return await Notification.create({ user: userId, title, message, type, link });
  } catch (err) {
    return null;
  }
};

module.exports = { notify };
