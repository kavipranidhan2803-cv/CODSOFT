import { Router } from 'express';
import {
  getEmployerApplications,
  getEmployerJobs,
  updateApplicationStatus,
} from '../controllers/employerController.js';
import { requireAuth, requireRole } from '../middleware/auth.js';

const router = Router();

router.use(requireAuth, requireRole('EMPLOYER'));

router.get('/jobs', getEmployerJobs);
router.get('/applications', getEmployerApplications);
router.patch('/applications/:id/status', updateApplicationStatus);

export default router;
