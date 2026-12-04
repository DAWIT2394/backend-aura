import { v2 as cloudinary } from 'cloudinary';
import fs from 'fs/promises';
import path from 'path';
import crypto from 'crypto';
import { fileURLToPath } from 'url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
export const UPLOAD_DIR = path.join(__dirname, '..', 'uploads');

let configured = false;

export function cloudinaryEnabled() {
  const { CLOUDINARY_CLOUD_NAME, CLOUDINARY_API_KEY, CLOUDINARY_API_SECRET } = process.env;
  const enabled = Boolean(CLOUDINARY_CLOUD_NAME && CLOUDINARY_API_KEY && CLOUDINARY_API_SECRET);
  if (enabled && !configured) {
    cloudinary.config({
      cloud_name: CLOUDINARY_CLOUD_NAME,
      api_key: CLOUDINARY_API_KEY,
      api_secret: CLOUDINARY_API_SECRET,
      secure: true,
    });
    configured = true;
  }
  return enabled;
}

const safeFolder = (folder) => (/^[a-z0-9-]{1,30}$/.test(folder || '') ? folder : 'general');

const EXT_BY_MIME = {
  'image/jpeg': '.jpg',
  'image/png': '.png',
  'image/webp': '.webp',
  'image/avif': '.avif',
  'image/gif': '.gif',
};

/**
 * Stores an uploaded image (multer memory file) and returns `{ url, publicId }`.
 * Uses Cloudinary when credentials are configured, otherwise saves to /uploads.
 */
export async function storeImage(file, folder) {
  const target = safeFolder(folder);

  if (cloudinaryEnabled()) {
    return new Promise((resolve, reject) => {
      const stream = cloudinary.uploader.upload_stream(
        {
          folder: `aura/${target}`,
          resource_type: 'image',
          transformation: [{ width: 2400, crop: 'limit', quality: 'auto', fetch_format: 'auto' }],
        },
        (err, result) => (err ? reject(err) : resolve({ url: result.secure_url, publicId: result.public_id }))
      );
      stream.end(file.buffer);
    });
  }

  const ext = EXT_BY_MIME[file.mimetype] || '.jpg';
  const name = `${target}-${Date.now()}-${crypto.randomBytes(6).toString('hex')}${ext}`;
  await fs.mkdir(UPLOAD_DIR, { recursive: true });
  await fs.writeFile(path.join(UPLOAD_DIR, name), file.buffer);
  return { url: `/uploads/${name}`, publicId: `local:${name}` };
}

/** Deletes a stored image. Silently ignores missing files and hand-entered URLs. */
export async function removeImage(publicId) {
  if (!publicId) return;
  try {
    if (publicId.startsWith('local:')) {
      const name = path.basename(publicId.slice(6)); // basename prevents path traversal
      await fs.unlink(path.join(UPLOAD_DIR, name));
    } else if (cloudinaryEnabled()) {
      await cloudinary.uploader.destroy(publicId);
    }
  } catch (err) {
    if (err.code !== 'ENOENT') console.warn(`Could not delete image ${publicId}:`, err.message);
  }
}
