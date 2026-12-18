const { defineModel, F } = require('../lib/mysqlOdm');

const ContactMessage = defineModel({
  name: 'ContactMessage',
  table: 'contact_messages',
  fields: {
    _id: F.id(),
    name: F.string('name', null),
    email: F.string('email', null),
    phone: F.string('phone', ''),
    subject: F.string('subject', null),
    message: F.string('message', null),
    isRead: F.boolean('is_read', false),
    createdAt: F.date('created_at', null),
    updatedAt: F.date('updated_at', null),
  },
});

module.exports = ContactMessage;
