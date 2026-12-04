import mongoose from 'mongoose';
import crypto from 'crypto';

export const BOOKING_STATUSES = ['pending', 'confirmed', 'completed', 'cancelled'];

// Unambiguous characters (no 0/O, 1/I)
const ALPHABET = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
export const makeReference = () =>
  'AUR-' + Array.from(crypto.randomBytes(6), (b) => ALPHABET[b % ALPHABET.length]).join('');

const bookingSchema = new mongoose.Schema(
  {
    reference: { type: String, unique: true, default: makeReference },
    name: { type: String, required: [true, 'Your name is required'], trim: true, maxlength: 80 },
    phone: {
      type: String,
      required: [true, 'A phone number is required'],
      trim: true,
      match: [/^[+\d][\d\s().-]{6,20}$/, 'Please enter a valid phone number'],
    },
    email: {
      type: String,
      trim: true,
      lowercase: true,
      default: '',
      match: [/^$|^\S+@\S+\.\S+$/, 'Please enter a valid email address'],
    },
    service: { type: mongoose.Schema.Types.ObjectId, ref: 'Service' },
    serviceTitle: { type: String, required: true }, // snapshot, survives service edits/deletes
    serviceCategory: { type: String, default: '' },
    date: { type: String, required: true, match: /^\d{4}-\d{2}-\d{2}$/ }, // salon-local YYYY-MM-DD
    time: { type: String, required: true, match: /^\d{2}:\d{2}$/ }, // salon-local HH:MM
    notes: { type: String, trim: true, maxlength: 500, default: '' },
    status: { type: String, enum: BOOKING_STATUSES, default: 'pending' },
    adminNotes: { type: String, trim: true, maxlength: 1000, default: '' },
  },
  { timestamps: true }
);

bookingSchema.index({ date: 1, time: 1, status: 1 });
bookingSchema.index({ status: 1, date: 1 });

export default mongoose.model('Booking', bookingSchema);
