import { Router } from 'express';
import { startAttempt } from '../controllers/attemptController.js';
import {
  createQuiz,
  deleteQuiz,
  getCategories,
  getQuizAnalytics,
  getQuizById,
  getQuizByShareCode,
  getQuizForEdit,
  getQuizLeaderboard,
  listMyQuizzes,
  listQuizzes,
  togglePublishQuiz,
  updateQuiz,
} from '../controllers/quizController.js';
import { optionalAuth, requireAuth } from '../middleware/auth.js';

const router = Router();

// Register static/prefixed routes BEFORE /:id so routes never collide
router.get('/categories', getCategories);
router.get('/code/:shareCode', getQuizByShareCode);
router.get('/mine', requireAuth, listMyQuizzes);

router.get('/', listQuizzes);
router.post('/', requireAuth, createQuiz);

router.post('/:id/attempts/start', optionalAuth, startAttempt);
router.get('/:id/leaderboard', optionalAuth, getQuizLeaderboard);
router.get('/:id/analytics', requireAuth, getQuizAnalytics);
router.get('/:id/edit', requireAuth, getQuizForEdit);
router.patch('/:id/publish', requireAuth, togglePublishQuiz);
router.get('/:id', optionalAuth, getQuizById);
router.put('/:id', requireAuth, updateQuiz);
router.delete('/:id', requireAuth, deleteQuiz);

export default router;
