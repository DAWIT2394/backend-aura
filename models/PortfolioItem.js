import mongoose from 'mongoose';
import { imageSchema } from './imageSchema.js';
import { audienceField } from './audience.js';

export const PORTFOLIO_CATEGORIES = ['hair', 'barber', 'beard', 'makeup', 'nails', 'skincare', 'transformations'];

const portfolioSchema = new mongoose.Schema(
  {
    title: { type: String, required: [true, 'Title is required'], trim: true, maxlength: 120 },
    description: { type: String, trim: true, maxlength: 500, default: '' },
    category: {
      type: String,
      required: [true, 'Category is required'],
      enum: { values: PORTFOLIO_CATEGORIES, message: 'Please choose a valid category' },
    },
    audience: audienceField,
    image: {
      type: imageSchema,
      required: true,
      validate: { validator: (v) => Boolean(v && v.url), message: 'An image is required' },
    },
    isFeatured: { type: Boolean, default: false },
  },
  { timestamps: true }
);

portfolioSchema.index({ category: 1, createdAt: -1 });

export default mongoose.model('PortfolioItem', portfolioSchema);
