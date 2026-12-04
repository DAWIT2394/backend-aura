import { Router } from 'express';
import rateLimit from 'express-rate-limit';
import { protect } from '../middleware/auth.js';
import { uploadSingleImage } from '../middleware/upload.js';
import createCrud from '../controllers/crudFactory.js';
import * as auth from '../controllers/authController.js';
import { getContent, updateContent } from '../controllers/contentController.js';
import { getStats } from '../controllers/dashboardController.js';
import { uploadImage } from '../controllers/uploadController.js';
import * as bookings from '../controllers/bookingController.js';
import Service from '../models/Service.js';
import PortfolioItem from '../models/PortfolioItem.js';
import Testimonial from '../models/Testimonial.js';

const router = Router();

/* ---------- Auth ---------- */
const loginLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 10,
  standardHeaders: 'draft-7',
  legacyHeaders: false,
  message: { message: 'Too many login attempts. Please try again in 15 minutes.' },
});

router.post('/auth/login', loginLimiter, auth.login);
router.get('/auth/me', protect, auth.me);
router.put('/auth/profile', protect, auth.updateProfile);
router.put('/auth/password', protect, auth.changePassword);

/* ---------- Content resources ---------- */
function mountCrud(path, controller) {
  router.get(`/${path}`, controller.listPublic); // public
  router.get(`/${path}/all`, protect, controller.listAll); // admin
  router.get(`/${path}/:id`, protect, controller.getOne);
  router.post(`/${path}`, protect, controller.create);
  router.put(`/${path}/:id`, protect, controller.update);
  router.patch(`/${path}/:id/toggle`, protect, controller.toggle);
  router.delete(`/${path}/:id`, protect, controller.remove);
}

mountCrud(
  'services',
  createCrud(Service, {
    entity: 'Service',
    fields: ['title', 'category', 'audience', 'description', 'image', 'isPublished', 'order'],
    toggleField: 'isPublished',
    publicFilter: { isPublished: true },
    sort: { order: 1, createdAt: -1 },
    searchFields: ['title', 'description', 'category'],
  })
);

mountCrud(
  'portfolio',
  createCrud(PortfolioItem, {
    entity: 'Portfolio image',
    fields: ['title', 'description', 'category', 'audience', 'image', 'isFeatured'],
    toggleField: 'isFeatured',
    searchFields: ['title', 'description'],
  })
);

mountCrud(
  'testimonials',
  createCrud(Testimonial, {
    entity: 'Testimonial',
    fields: ['name', 'role', 'message', 'rating', 'photo', 'isVisible'],
    imageField: 'photo',
    titleField: 'name',
    toggleField: 'isVisible',
    publicFilter: { isVisible: true },
    searchFields: ['name', 'message', 'role'],
  })
);

/* ---------- Site content ---------- */
router.get('/content', getContent);
router.put('/content', protect, updateContent);

/* ---------- Bookings ---------- */
const bookingLimiter = rateLimit({
  windowMs: 60 * 60 * 1000,
  limit: 8,
  standardHeaders: 'draft-7',
  legacyHeaders: false,
  message: { message: 'Too many booking requests. Please call the salon or try again later.' },
});

router.get('/bookings/availability', bookings.getAvailability); // public
router.post('/bookings', bookingLimiter, bookings.createBooking); // public
router.get('/bookings', protect, bookings.listBookings);
router.patch('/bookings/:id', protect, bookings.updateBooking);
router.delete('/bookings/:id', protect, bookings.deleteBooking);

/* ---------- Dashboard & uploads ---------- */
router.get('/dashboard/stats', protect, getStats);
router.post('/uploads', protect, uploadSingleImage, uploadImage);

router.get('/health', (req, res) => res.json({ status: 'ok', time: new Date().toISOString() }));

export default router;
