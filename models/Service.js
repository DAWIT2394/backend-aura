import mongoose from 'mongoose';
import { imageSchema, emptyImage } from './imageSchema.js';
import { audienceField } from './audience.js';

export const SERVICE_CATEGORIES = ['Hair', 'Barber', 'Beard & Shave', 'Makeup', 'Nails', 'Skincare', 'Bridal', 'Grooming', 'Wellness'];

const serviceSchema = new mongoose.Schema(
  {
    title: { type: String, required: [true, 'Service name is required'], trim: true, maxlength: 100 },
    category: {
      type: String,
      required: [true, 'Category is required'],
      enum: { values: SERVICE_CATEGORIES, message: 'Please choose a valid category' },
    },
    description: {
      type: String,
      required: [true, 'A short description is required'],
      trim: true,
      maxlength: [600, 'Description must be 600 characters or fewer'],
    },
    audience: audienceField,
    image: { type: imageSchema, default: emptyImage },
    isPublished: { type: Boolean, default: true },
    order: { type: Number, default: 0 },
  },
  { timestamps: true }
);

serviceSchema.index({ isPublished: 1, order: 1 });

export default mongoose.model('Service', serviceSchema);
