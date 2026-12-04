import PortfolioItem from '../models/PortfolioItem.js';
import Service from '../models/Service.js';
import Testimonial from '../models/Testimonial.js';
import Activity from '../models/Activity.js';
import Booking from '../models/Booking.js';
import { salonNow } from '../utils/slots.js';
import asyncHandler from '../utils/asyncHandler.js';

/** GET /api/dashboard/stats */
export const getStats = asyncHandler(async (req, res) => {
  const today = salonNow().date;
  const [bookingsPending, bookingsToday, upcoming] = await Promise.all([
    Booking.countDocuments({ status: 'pending' }),
    Booking.countDocuments({ date: today, status: { $in: ['pending', 'confirmed'] } }),
    Booking.find({ date: { $gte: today }, status: { $in: ['pending', 'confirmed'] } })
      .sort({ date: 1, time: 1 })
      .limit(5)
      .lean(),
  ]);
  const [portfolio, featured, services, published, testimonials, visible, recent] = await Promise.all([
    PortfolioItem.countDocuments(),
    PortfolioItem.countDocuments({ isFeatured: true }),
    Service.countDocuments(),
    Service.countDocuments({ isPublished: true }),
    Testimonial.countDocuments(),
    Testimonial.countDocuments({ isVisible: true }),
    Activity.find().sort({ createdAt: -1 }).limit(8).lean(),
  ]);

  res.json({
    portfolio: { total: portfolio, featured },
    services: { total: services, published },
    testimonials: { total: testimonials, visible },
    bookings: { pending: bookingsPending, today: bookingsToday, upcoming },
    recent,
  });
});
