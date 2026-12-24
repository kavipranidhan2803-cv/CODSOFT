import { Router } from 'express';
import {
  getCandidateApplications,
  getCandidateSavedJobs,
  updateCandidateProfile,
} from '../controllers/candidateController.js';
import { requireAuth, requireRole } from '../middleware/auth.js';
import { uploadResumeOptional } from '../middleware/upload.js';

const router = Router();

router.use(requireAuth, requireRole('CANDIDATE'));

router.get('/applications', getCandidateApplications);
router.get('/saved-jobs', getCandidateSavedJobs);
router.patch('/profile', uploadResumeOptional, updateCandidateProfile);

export default router;
