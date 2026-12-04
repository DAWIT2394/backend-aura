import asyncHandler, { httpError } from '../utils/asyncHandler.js';
import { storeImage } from '../utils/storage.js';

/**
 * POST /api/uploads  (multipart field "image", optional body.folder) → { url, publicId }
 * The returned object is then saved onto a service / portfolio item / content section.
 * Old images are cleaned up automatically when a record is updated or deleted.
 */
export const uploadImage = asyncHandler(async (req, res) => {
  if (!req.file) throw httpError(400, 'Please choose an image to upload');
  const image = await storeImage(req.file, req.body?.folder);
  res.status(201).json(image);
});
