const bcrypt = require('bcryptjs');
const { defineModel, F } = require('../lib/mysqlOdm');

const ROLES = ['customer', 'kitchen_staff', 'admin', 'super_admin'];

const User = defineModel({
  name: 'User',
  table: 'users',
  hidden: ['password', 'resetPasswordToken', 'resetPasswordExpires'],
  fields: {
    _id: F.id(),
    name: F.string('name', null),
    email: F.string('email', null),
    phone: F.string('phone', null),
    password: F.string('password', null),
    role: F.string('role', 'customer'),
    isActive: F.boolean('is_active', true),
    avatar: F.string('avatar', ''),
    resetPasswordToken: F.string('reset_password_token', null),
    resetPasswordExpires: F.date('reset_password_expires', null),
    lastLoginAt: F.date('last_login_at', null),
    createdAt: F.date('created_at', null),
    updatedAt: F.date('updated_at', null),
  },
  methods: {
    comparePassword(candidate) {
      return bcrypt.compare(candidate, this.password);
    },
  },
  beforeSave: async (doc) => {
    // Hash only a new or changed password so profile/login saves keep the
    // existing hash untouched.
    if (!doc.password) return;
    if (doc._isNew || doc._changed('password')) {
      doc.password = await bcrypt.hash(doc.password, 12);
    }
  },
});

module.exports = User;
module.exports.ROLES = ROLES;
