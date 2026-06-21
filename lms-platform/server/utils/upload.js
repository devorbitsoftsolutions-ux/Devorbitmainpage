import multer from 'multer';
import path from 'path';
import { isS3Configured, uploadToS3 } from './s3Upload.js';

// If S3 is configured, use memoryStorage; otherwise use local disk
let storage;
if (isS3Configured()) {
  storage = multer.memoryStorage();
} else {
  storage = multer.diskStorage({
    destination: (req, file, cb) => {
      cb(null, 'uploads/');
    },
    filename: (req, file, cb) => {
      const unique = Date.now() + '-' + Math.round(Math.random() * 1E9);
      cb(null, unique + path.extname(file.originalname));
    },
  });
}

const fileFilter = (req, file, cb) => {
  const allowed = /jpeg|jpg|png|gif|pdf|zip|mp4|webm|mov/;
  const extname = allowed.test(path.extname(file.originalname).toLowerCase());
  const mimetype = allowed.test(file.mimetype);
  if (extname || mimetype) return cb(null, true);
  cb(new Error('File type not allowed'), false);
};

const upload = multer({
  storage,
  fileFilter,
  limits: { fileSize: 50 * 1024 * 1024 }, // 50MB
});

// Middleware that uploads to S3 after multer processes the file
export function uploadToCloud(fieldName) {
  return (req, res, next) => {
    upload.single(fieldName)(req, res, async (err) => {
      if (err) return next(err);
      if (!req.file) return next();
      if (isS3Configured()) {
        try {
          const result = await uploadToS3(req.file);
          req.file.path = result.url;
          req.file.key = result.key;
        } catch (s3Err) {
          return next(s3Err);
        }
      }
      next();
    });
  };
}

export default upload;
