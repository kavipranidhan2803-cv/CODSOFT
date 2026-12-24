import { Router } from 'express';
import { getMe, login, register } from '../controllers/authController.js';
import { requireAuth, requireRole } from '../middleware/auth.js';

const router = Router();

router.post('/register', register);
router.post('/login', login);
router.get('/me', requireAuth, getMe);

// Protected role-based smoke-test endpoints
router.get('/check/employer', requireAuth, requireRole('EMPLOYER'), (req, res) => {
  res.status(200).json({
    ok: true,
    role: req.user.role,
    message: 'Employer access verified.',
  });
});

router.get('/check/candidate', requireAuth, requireRole('CANDIDATE'), (req, res) => {
  res.status(200).json({
    ok: true,
    role: req.user.role,
    message: 'Candidate access verified.',
  });
});

export default router;
