import { Router } from 'express';
import {
  createJob,
  deleteJob,
  getJobById,
  listJobs,
  toggleSaveJob,
  updateJob,
} from '../controllers/jobController.js';
import { applyToJob } from '../controllers/candidateController.js';
import { optionalAuth, requireAuth, requireRole } from '../middleware/auth.js';
import { uploadResumeOptional } from '../middleware/upload.js';

const router = Router();

router.get('/', optionalAuth, listJobs);
router.post('/', requireAuth, requireRole('EMPLOYER'), createJob);
router.get('/:id', optionalAuth, getJobById);
router.put('/:id', requireAuth, requireRole('EMPLOYER'), updateJob);
router.delete('/:id', requireAuth, requireRole('EMPLOYER'), deleteJob);
router.post('/:id/save', requireAuth, requireRole('CANDIDATE'), toggleSaveJob);
router.post(
  '/:id/apply',
  requireAuth,
  requireRole('CANDIDATE'),
  uploadResumeOptional,
  applyToJob
);

export default router;
