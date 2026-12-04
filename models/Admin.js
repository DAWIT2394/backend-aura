import mongoose from 'mongoose';
import bcrypt from 'bcryptjs';
import { imageSchema, emptyImage } from './imageSchema.js';

const adminSchema = new mongoose.Schema(
  {
    name: { type: String, required: [true, 'Name is required'], trim: true, maxlength: 80 },
    email: {
      type: String,
      required: [true, 'Email is required'],
      unique: true,
      lowercase: true,
      trim: true,
      match: [/^\S+@\S+\.\S+$/, 'Please provide a valid email address'],
    },
    password: {
      type: String,
      required: [true, 'Password is required'],
      minlength: [8, 'Password must be at least 8 characters'],
      select: false,
    },
    avatar: { type: imageSchema, default: emptyImage },
    passwordChangedAt: Date,
  },
  { timestamps: true }
);

adminSchema.pre('save', async function hashPassword() {
  if (!this.isModified('password')) return;
  this.password = await bcrypt.hash(this.password, 12);
  // Backdate by 1s so a token issued right after the change is still valid.
  if (!this.isNew) this.passwordChangedAt = new Date(Date.now() - 1000);
});

adminSchema.methods.matchPassword = function matchPassword(candidate) {
  return bcrypt.compare(candidate, this.password);
};

adminSchema.methods.changedPasswordAfter = function changedPasswordAfter(tokenIssuedAt) {
  if (!this.passwordChangedAt) return false;
  return Math.floor(this.passwordChangedAt.getTime() / 1000) > tokenIssuedAt;
};

adminSchema.methods.toSafeJSON = function toSafeJSON() {
  return { _id: this._id, name: this.name, email: this.email, avatar: this.avatar, createdAt: this.createdAt };
};

export default mongoose.model('Admin', adminSchema);
