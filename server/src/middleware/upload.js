import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import multer from 'multer';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

export const UPLOADS_DIR = path.resolve(__dirname, '../../uploads');
export const MAX_RESUME_SIZE_BYTES = 5 * 1024 * 1024; // 5 MB

// Ensure uploads directory exists at startup
fs.mkdirSync(UPLOADS_DIR, { recursive: true });

const ALLOWED_EXTENSIONS = new Set(['.pdf', '.doc', '.docx']);
const ALLOWED_MIME_TYPES = new Set([
  'application/pdf',
  'application/msword',
  'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
]);

const storage = multer.diskStorage({
  destination: (_req, _file, cb) => {
    fs.mkdirSync(UPLOADS_DIR, { recursive: true });
    cb(null, UPLOADS_DIR);
  },
  filename: (_req, file, cb) => {
    const ext = path.extname(file.originalname || '').toLowerCase();
    const safeExt = ALLOWED_EXTENSIONS.has(ext) ? ext : '.pdf';
    const rawBase = path
      .basename(file.originalname || 'resume', ext)
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-+|-+$/g, '')
      .slice(0, 40);
    const base = rawBase || 'resume';
    const unique = `${Date.now()}-${crypto.randomBytes(6).toString('hex')}`;
    cb(null, `${base}-${unique}${safeExt}`);
  },
});

function fileFilter(_req, file, cb) {
  const ext = path.extname(file.originalname || '').toLowerCase();
  const mime = (file.mimetype || '').toLowerCase();

  if (!ALLOWED_EXTENSIONS.has(ext) || !ALLOWED_MIME_TYPES.has(mime)) {
    const err = new Error('Only PDF, DOC, and DOCX resume files are allowed.');
    err.status = 400;
    err.code = 'INVALID_FILE_TYPE';
    return cb(err, false);
  }

  return cb(null, true);
}

const resumeUploader = multer({
  storage,
  fileFilter,
  limits: {
    fileSize: MAX_RESUME_SIZE_BYTES,
    files: 1,
  },
});

export function uploadResumeOptional(req, res, next) {
  const contentType = (req.headers['content-type'] || '').toLowerCase();
  if (!contentType.includes('multipart/form-data')) {
    return next();
  }

  resumeUploader.single('resume')(req, res, (err) => {
    if (!err) return next();

    if (err instanceof multer.MulterError) {
      if (err.code === 'LIMIT_FILE_SIZE') {
        return res.status(400).json({
          error: 'FileTooLarge',
          message: 'Resume file must be 5 MB or smaller.',
        });
      }
      return res.status(400).json({
        error: 'UploadError',
        message: err.message || 'Invalid file upload.',
      });
    }

    if (err.code === 'INVALID_FILE_TYPE' || err.status === 400) {
      return res.status(400).json({
        error: 'InvalidFileType',
        message: err.message || 'Only PDF, DOC, and DOCX resume files are allowed.',
      });
    }

    return next(err);
  });
}

export function getUploadedResumeUrl(file) {
  if (!file?.filename) return '';
  return `/uploads/${file.filename}`;
}
