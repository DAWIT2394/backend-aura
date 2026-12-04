import mongoose from 'mongoose';

/**
 * Shared sub-document for every stored image.
 * `publicId` is the Cloudinary public id, or `local:<filename>` for local uploads.
 * Remote URLs added by hand (e.g. seed data) have an empty publicId.
 */
export const imageSchema = new mongoose.Schema(
  {
    url: { type: String, default: '', trim: true },
    publicId: { type: String, default: '' },
  },
  { _id: false }
);

export const emptyImage = () => ({ url: '', publicId: '' });
