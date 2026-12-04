import mongoose from 'mongoose';
import { imageSchema, emptyImage } from './imageSchema.js';

const hoursSchema = new mongoose.Schema(
  {
    day: { type: String, required: true },
    open: { type: String, default: '09:00' },
    close: { type: String, default: '19:00' },
    closed: { type: Boolean, default: false },
  },
  { _id: false }
);

const teamMemberSchema = new mongoose.Schema({
  name: { type: String, trim: true, required: true },
  role: { type: String, trim: true, default: '' },
  bio: { type: String, trim: true, default: '' },
  photo: { type: imageSchema, default: emptyImage },
});

const defaultHours = () => [
  { day: 'Monday', open: '09:00', close: '19:00', closed: false },
  { day: 'Tuesday', open: '09:00', close: '19:00', closed: false },
  { day: 'Wednesday', open: '09:00', close: '19:00', closed: false },
  { day: 'Thursday', open: '09:00', close: '20:00', closed: false },
  { day: 'Friday', open: '09:00', close: '20:00', closed: false },
  { day: 'Saturday', open: '08:00', close: '18:00', closed: false },
  { day: 'Sunday', open: '10:00', close: '16:00', closed: true },
];

/** Singleton document holding all editable page copy. */
const siteContentSchema = new mongoose.Schema(
  {
    hero: {
      eyebrow: { type: String, default: 'AURA Beauty Salon & Barber' },
      headline: { type: String, default: 'Discover Your Natural Beauty.' },
      subheadline: {
        type: String,
        default:
          'A calm, considered space for women and men — where expert stylists, barbers and artists bring out the best version of you in hair, grooming, makeup, nails and skin.',
      },
      ctaText: { type: String, default: 'Explore Our Services' },
      image: { type: imageSchema, default: emptyImage },
    },
    about: {
      title: { type: String, default: 'Beauty, thoughtfully crafted.' },
      intro: {
        type: String,
        default:
          'AURA was founded on a simple belief: true beauty is revealed, not created. From colour and bridal makeup to sharp fades and beard sculpting, every service is tailored to you and finished with an editorial eye.',
      },
      story: {
        type: String,
        default:
          'What began as a small studio with two chairs has grown into a sanctuary for modern beauty. Our team of stylists, makeup artists and skin specialists share one obsession — the details. From the first consultation to the final reveal, we take the time to listen, advise and create looks that feel effortlessly yours.',
      },
      philosophy: {
        type: String,
        default:
          'We believe in enhancing, never masking. Gentle techniques, premium products and honest advice — so you leave looking like yourself, only more luminous.',
      },
      mission: {
        type: String,
        default:
          'Our commitment is simple: every guest leaves feeling cared for, confident and beautiful. If something is not perfect, we will make it right.',
      },
      image: { type: imageSchema, default: emptyImage },
      atmosphere: { type: [imageSchema], default: [] },
    },
    contact: {
      address: { type: String, default: '24 Blossom Avenue, City Centre' },
      phone: { type: String, default: '+1 (555) 010-2024' },
      email: { type: String, default: 'hello@aurasalon.com' },
      mapEmbedUrl: { type: String, default: '' },
    },
    social: {
      instagram: { type: String, default: 'https://instagram.com/' },
      facebook: { type: String, default: 'https://facebook.com/' },
      tiktok: { type: String, default: '' },
      pinterest: { type: String, default: '' },
      whatsapp: { type: String, default: '' },
      instagramHandle: { type: String, default: '@aurabeautysalon' },
    },
    booking: {
      enabled: { type: Boolean, default: true },
      slotMinutes: { type: Number, enum: [15, 30, 45, 60, 90, 120], default: 30 },
      capacity: { type: Number, min: 1, max: 20, default: 2 }, // bookings allowed per time slot
      leadHours: { type: Number, min: 0, max: 72, default: 2 }, // minimum notice
      maxDaysAhead: { type: Number, min: 1, max: 180, default: 30 },
      note: {
        type: String,
        default: 'Your request will be confirmed by our team by phone or message. No payment is needed online.',
      },
    },
    collections: {
      eyebrow: { type: String, default: 'The Collection' },
      title: { type: String, default: 'Crafted for her. Tailored for him.' },
      intro: {
        type: String,
        default: 'Two distinct experiences under one roof — a refined beauty salon and a modern barber studio.',
      },
      women: {
        title: { type: String, default: "Women's Collection" },
        description: {
          type: String,
          default: 'Colour, cuts, blow-dries, bridal makeup, nails and skin rituals — designed to reveal your natural radiance.',
        },
        image: { type: imageSchema, default: emptyImage },
      },
      men: {
        title: { type: String, default: "Men's Collection" },
        description: {
          type: String,
          default: 'Precision cuts, skin fades, hot-towel shaves and beard sculpting — classic barbering with a modern edge.',
        },
        image: { type: imageSchema, default: emptyImage },
      },
    },
    hours: { type: [hoursSchema], default: defaultHours },
    team: { type: [teamMemberSchema], default: [] },
  },
  { timestamps: true }
);

siteContentSchema.statics.getSingleton = async function getSingleton() {
  const existing = await this.findOne();
  if (existing) return existing;
  return this.create({});
};

export default mongoose.model('SiteContent', siteContentSchema);
