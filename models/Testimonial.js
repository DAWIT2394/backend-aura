import mongoose from 'mongoose';
import { imageSchema, emptyImage } from './imageSchema.js';

const testimonialSchema = new mongoose.Schema(
  {
    name: { type: String, required: [true, 'Customer name is required'], trim: true, maxlength: 80 },
    role: { type: String, trim: true, maxlength: 80, default: '' }, // e.g. "Bridal client"
    message: {
      type: String,
      required: [true, 'Feedback is required'],
      trim: true,
      maxlength: [700, 'Feedback must be 700 characters or fewer'],
    },
    rating: { type: Number, min: 1, max: 5, default: 5 },
    photo: { type: imageSchema, default: emptyImage },
    isVisible: { type: Boolean, default: true },
  },
  { timestamps: true }
);

export default mongoose.model('Testimonial', testimonialSchema);
