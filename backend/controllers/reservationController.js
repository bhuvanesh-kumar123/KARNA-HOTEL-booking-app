const Reservation = require('../models/Reservation');
const ApiError = require('../utils/ApiError');
const asyncHandler = require('../utils/asyncHandler');
const { notify } = require('../services/notificationService');

const SLOT_CAPACITY = 30; // guests per 30-minute slot
const OPENING = 11 * 60; // 11:00
const CLOSING = 22 * 60; // 22:00

const buildSlots = () => {
  const slots = [];
  for (let t = OPENING; t < CLOSING; t += 30) {
    const h = Math.floor(t / 60);
    const m = t % 60;
    slots.push(`${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`);
  }
  return slots;
};

// Use the restaurant's local date (IST) rather than UTC so early-morning
// bookings are not treated as the previous day.
const todayString = () =>
  new Intl.DateTimeFormat('en-CA', {
    timeZone: 'Asia/Kolkata',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).format(new Date());

const getAvailability = asyncHandler(async (req, res) => {
  const { date } = req.query;
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date || '')) throw new ApiError(400, 'A valid date is required');
  if (date < todayString()) throw new ApiError(400, 'Date cannot be in the past');

  const reservations = await Reservation.aggregate([
    { $match: { date, status: { $in: ['pending', 'confirmed'] } } },
    { $group: { _id: '$time', booked: { $sum: '$guests' } } },
  ]);
  const bookedMap = reservations.reduce((acc, r) => ({ ...acc, [r._id]: r.booked }), {});

  const slots = buildSlots().map((time) => {
    const booked = bookedMap[time] || 0;
    return {
      time,
      booked,
      capacity: SLOT_CAPACITY,
      available: Math.max(0, SLOT_CAPACITY - booked),
      isAvailable: booked < SLOT_CAPACITY,
    };
  });

  res.json({ success: true, data: { date, slots } });
});

const createReservation = asyncHandler(async (req, res) => {
  const { name, email, phone, date, time, guests, notes } = req.body;

  if (date < todayString()) throw new ApiError(400, 'Reservation date cannot be in the past');
  if (!buildSlots().includes(time)) {
    throw new ApiError(400, 'Please choose a valid time slot between 11:00 and 21:30');
  }

  const booked = await Reservation.aggregate([
    { $match: { date, time, status: { $in: ['pending', 'confirmed'] } } },
    { $group: { _id: null, guests: { $sum: '$guests' } } },
  ]);
  const bookedGuests = booked.length ? booked[0].guests : 0;
  if (bookedGuests + Number(guests) > SLOT_CAPACITY) {
    throw new ApiError(409, 'This time slot is fully booked. Please choose another time.');
  }

  const duplicate = await Reservation.findOne({
    phone,
    date,
    time,
    status: { $in: ['pending', 'confirmed'] },
  });
  if (duplicate) throw new ApiError(409, 'You already have a reservation for this slot');

  const reservation = await Reservation.create({
    user: req.user ? req.user._id : null,
    name,
    email,
    phone,
    date,
    time,
    guests,
    notes: notes || '',
    status: 'pending',
  });

  if (req.user) {
    await notify({
      userId: req.user._id,
      title: 'Reservation received',
      message: `Your table for ${guests} on ${date} at ${time} is pending confirmation.`,
      type: 'reservation',
    });
  }

  res.status(201).json({
    success: true,
    message: 'Reservation submitted. We will confirm it shortly.',
    data: { reservation },
  });
});

const myReservations = asyncHandler(async (req, res) => {
  const reservations = await Reservation.find({ user: req.user._id }).sort('-date -time');
  res.json({ success: true, data: { reservations } });
});

const cancelMyReservation = asyncHandler(async (req, res) => {
  const reservation = await Reservation.findOne({ _id: req.params.id, user: req.user._id });
  if (!reservation) throw new ApiError(404, 'Reservation not found');
  if (['completed', 'cancelled'].includes(reservation.status)) {
    throw new ApiError(400, 'This reservation can no longer be cancelled');
  }
  reservation.status = 'cancelled';
  await reservation.save();
  res.json({ success: true, message: 'Reservation cancelled', data: { reservation } });
});

const adminList = asyncHandler(async (req, res) => {
  const filter = {};
  if (req.query.status) filter.status = req.query.status;
  if (req.query.date) filter.date = req.query.date;
  const reservations = await Reservation.find(filter).sort('-date -time');
  res.json({ success: true, data: { reservations } });
});

const updateStatus = asyncHandler(async (req, res) => {
  const { status, tableNumber } = req.body;
  if (!['pending', 'confirmed', 'rejected', 'completed', 'cancelled'].includes(status)) {
    throw new ApiError(400, 'Invalid reservation status');
  }
  const reservation = await Reservation.findById(req.params.id);
  if (!reservation) throw new ApiError(404, 'Reservation not found');

  reservation.status = status;
  if (tableNumber !== undefined) reservation.tableNumber = tableNumber;
  await reservation.save();

  if (reservation.user) {
    await notify({
      userId: reservation.user,
      title: `Reservation ${status}`,
      message: `Your table reservation on ${reservation.date} at ${reservation.time} is ${status}.`,
      type: 'reservation',
    });
  }

  res.json({ success: true, message: 'Reservation updated', data: { reservation } });
});

module.exports = {
  getAvailability,
  createReservation,
  myReservations,
  cancelMyReservation,
  adminList,
  updateStatus,
};
