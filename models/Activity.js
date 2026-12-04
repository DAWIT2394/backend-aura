import mongoose from 'mongoose';

// Lightweight log that powers "Recent content updates" on the dashboard.
const activitySchema = new mongoose.Schema(
  {
    action: { type: String, enum: ['created', 'updated', 'deleted'], required: true },
    entity: { type: String, required: true }, // "Service", "Portfolio image", ...
    title: { type: String, default: '' },
  },
  { timestamps: true }
);

// Auto-expire entries after 90 days so the collection stays small.
activitySchema.index({ createdAt: 1 }, { expireAfterSeconds: 60 * 60 * 24 * 90 });

export default mongoose.model('Activity', activitySchema);
