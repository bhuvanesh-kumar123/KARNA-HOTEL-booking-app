const { defineModel, F } = require('../lib/mysqlOdm');

const Notification = defineModel({
  name: 'Notification',
  table: 'notifications',
  fields: {
    _id: F.id(),
    user: F.ref('user_id', 'User'),
    title: F.string('title', null),
    message: F.string('message', null),
    type: F.string('type', 'system'),
    isRead: F.boolean('is_read', false),
    link: F.string('link', ''),
    createdAt: F.date('created_at', null),
    updatedAt: F.date('updated_at', null),
  },
});

module.exports = Notification;
