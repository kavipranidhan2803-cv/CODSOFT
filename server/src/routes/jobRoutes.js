import { Router } from 'express';
import { getJobById, listJobs, toggleSaveJob } from '../controllers/jobController.js';
import { optionalAuth, requireAuth, requireRole } from '../middleware/auth.js';

const router = Router();

router.get('/', optionalAuth, listJobs);
router.get('/:id', optionalAuth, getJobById);
router.post('/:id/save', requireAuth, requireRole('CANDIDATE'), toggleSaveJob);

export default router;
