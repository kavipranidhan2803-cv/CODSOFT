import { Router } from 'express';
import {
  checkAnswer,
  getAttemptById,
  listMyAttempts,
  submitAttempt,
} from '../controllers/attemptController.js';
import { optionalAuth, requireAuth } from '../middleware/auth.js';

const router = Router();

// Register /mine BEFORE /:attemptId so routes never collide
router.get('/mine', requireAuth, listMyAttempts);
router.get('/:attemptId', optionalAuth, getAttemptById);
router.post('/:attemptId/check', optionalAuth, checkAnswer);
router.post('/:attemptId/submit', optionalAuth, submitAttempt);

export default router;
