import multer from 'multer';

const ALLOWED = ['image/jpeg', 'image/png', 'image/webp', 'image/avif', 'image/gif'];
export const MAX_FILE_SIZE = 5 * 1024 * 1024; // 5 MB

export const uploadSingleImage = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: MAX_FILE_SIZE, files: 1 },
  fileFilter: (req, file, cb) => {
    if (ALLOWED.includes(file.mimetype)) return cb(null, true);
    const err = new Error('Only JPG, PNG, WEBP, AVIF or GIF images are allowed');
    err.status = 400;
    cb(err);
  },
}).single('image');
