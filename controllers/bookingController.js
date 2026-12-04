import Booking, { BOOKING_STATUSES } from '../models/Booking.js';
import Service from '../models/Service.js';
import SiteContent from '../models/SiteContent.js';
import asyncHandler, { httpError } from '../utils/asyncHandler.js';
import { logActivity } from '../utils/activity.js';
import { buildSlots, isValidDate, salonNow } from '../utils/slots.js';

const escapeRegex = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

async function bookedCountsFor(date) {
  const rows = await Booking.aggregate([
    { $match: { date, status: { $ne: 'cancelled' } } },
    { $group: { _id: '$time', count: { $sum: 1 } } },
  ]);
  return Object.fromEntries(rows.map((r) => [r._id, r.count]));
}

async function slotsFor(date) {
  const content = await SiteContent.getSingleton();
  const settings = content.booking || {};
  if (settings.enabled === false) return { closed: true, reason: 'Online booking is currently unavailable.', slots: [] };
  return buildSlots({ date, hours: content.hours, settings, bookedCounts: await bookedCountsFor(date) });
}

/* ------------------------------ Public ------------------------------ */

/** GET /api/bookings/availability?date=YYYY-MM-DD */
export const getAvailability = asyncHandler(async (req, res) => {
  const { date } = req.query;
  if (!isValidDate(date)) throw httpError(400, 'Please choose a valid date');
  res.json({ date, today: salonNow().date, ...(await slotsFor(date)) });
});

/** POST /api/bookings — create a booking request */
export const createBooking = asyncHandler(async (req, res) => {
  const { name, phone, email, serviceId, date, time, notes, website } = req.body || {};

  // Honeypot field: real users never fill it in
  if (website) return res.status(201).json({ reference: 'AUR-RECEIVED', status: 'pending' });

  if (!isValidDate(date) || !/^\d{2}:\d{2}$/.test(time || '')) throw httpError(400, 'Please choose a date and time');

  const service = await Service.findOne({ _id: serviceId, isPublished: true }).catch(() => null);
  if (!service) throw httpError(400, 'Please choose a service');

  const { closed, reason, slots } = await slotsFor(date);
  if (closed) throw httpError(400, reason);
  const slot = slots.find((s) => s.time === time);
  if (!slot) throw httpError(400, 'That time is not available. Please choose another.');
  if (!slot.available) throw httpError(409, 'Sorry, that time has just been taken. Please choose another.');

  const duplicate = await Booking.exists({
    phone: String(phone || '').trim(),
    date,
    time,
    status: { $ne: 'cancelled' },
  });
  if (duplicate) throw httpError(409, 'You already have a booking at this time.');

  const booking = await Booking.create({
    name,
    phone,
    email,
    notes,
    date,
    time,
    service: service._id,
    serviceTitle: service.title,
    serviceCategory: service.category,
  });

  logActivity('created', 'Booking', `${booking.name} — ${booking.serviceTitle} (${date} ${time})`);

  res.status(201).json({
    reference: booking.reference,
    name: booking.name,
    serviceTitle: booking.serviceTitle,
    date: booking.date,
    time: booking.time,
    status: booking.status,
  });
});

/* ------------------------------ Admin ------------------------------ */

/** GET /api/bookings?status=&date=&upcoming=true&search= → { items, counts } */
export const listBookings = asyncHandler(async (req, res) => {
  const { status, date, upcoming, search } = req.query;
  const base = {};
  if (date && isValidDate(date)) base.date = date;
  else if (upcoming === 'true') base.date = { $gte: salonNow().date };
  if (search) {
    const rx = new RegExp(escapeRegex(String(search).slice(0, 100)), 'i');
    base.$or = [{ name: rx }, { phone: rx }, { email: rx }, { reference: rx }, { serviceTitle: rx }];
  }

  const filter = { ...base };
  if (status && BOOKING_STATUSES.includes(status)) filter.status = status;

  const sort = upcoming === 'true' || date ? { date: 1, time: 1 } : { date: -1, time: -1 };

  const [items, grouped] = await Promise.all([
    Booking.find(filter).sort(sort).limit(500).lean(),
    Booking.aggregate([{ $match: base }, { $group: { _id: '$status', count: { $sum: 1 } } }]),
  ]);

  const counts = Object.fromEntries(BOOKING_STATUSES.map((s) => [s, 0]));
  grouped.forEach((g) => (counts[g._id] = g.count));
  counts.all = Object.values(counts).reduce((a, b) => a + b, 0);

  res.json({ items, counts });
});

/** PATCH /api/bookings/:id  body: { status?, adminNotes? } */
export const updateBooking = asyncHandler(async (req, res) => {
  const booking = await Booking.findById(req.params.id);
  if (!booking) throw httpError(404, 'Booking not found');

  const { status, adminNotes } = req.body || {};
  if (status !== undefined) {
    if (!BOOKING_STATUSES.includes(status)) throw httpError(400, 'Invalid status');
    booking.status = status;
  }
  if (adminNotes !== undefined) booking.adminNotes = adminNotes;
  await booking.save();

  logActivity('updated', 'Booking', `${booking.reference} → ${booking.status}`);
  res.json(booking);
});

/** DELETE /api/bookings/:id */
export const deleteBooking = asyncHandler(async (req, res) => {
  const booking = await Booking.findByIdAndDelete(req.params.id);
  if (!booking) throw httpError(404, 'Booking not found');
  logActivity('deleted', 'Booking', booking.reference);
  res.json({ message: 'Booking deleted', id: booking._id });
});
