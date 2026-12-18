const { defineModel, F } = require('../lib/mysqlOdm');

const Reservation = defineModel({
  name: 'Reservation',
  table: 'reservations',
  fields: {
    _id: F.id(),
    user: F.ref('user_id', 'User'),
    name: F.string('name', null),
    email: F.string('email', null),
    phone: F.string('phone', null),
    date: F.string('date', null),
    time: F.string('time', null),
    guests: F.number('guests', 1),
    status: F.string('status', 'pending'),
    tableNumber: F.string('table_number', ''),
    notes: F.string('notes', ''),
    createdAt: F.date('created_at', null),
    updatedAt: F.date('updated_at', null),
  },
});

module.exports = Reservation;
