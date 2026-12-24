import { QuizMode } from '@prisma/client';
import { prisma } from '../config/db.js';

function shuffleArray(items) {
  const arr = [...items];
  for (let i = arr.length - 1; i > 0; i -= 1) {
    const j = Math.floor(Math.random() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}

function roundOneDecimal(value) {
  return Math.round(value * 10) / 10;
}

function buildReviewFromAttempt(attempt, quizQuestions) {
  const storedAnswers = Array.isArray(attempt.answers) ? attempt.answers : [];
  const answerByQuestionId = new Map(
    storedAnswers.map((item) => [item.questionId, item])
  );
  const questionById = new Map(quizQuestions.map((q) => [q.id, q]));

  // Preserve graded answer order first, then append any missing questions
  const orderedIds = [];
  for (const item of storedAnswers) {
    if (questionById.has(item.questionId) && !orderedIds.includes(item.questionId)) {
      orderedIds.push(item.questionId);
    }
  }
  for (const q of quizQuestions) {
    if (!orderedIds.includes(q.id)) {
      orderedIds.push(q.id);
    }
  }

  return orderedIds.map((qId, idx) => {
    const q = questionById.get(qId);
    const saved = answerByQuestionId.get(qId);
    const selectedIndex =
      saved && Number.isInteger(saved.selectedIndex) ? saved.selectedIndex : null;
    const isCorrect = selectedIndex !== null && selectedIndex === q.correctIndex;

    return {
      questionId: q.id,
      order: idx,
      text: q.text,
      options: q.options,
      selectedIndex,
      correctIndex: q.correctIndex,
      isCorrect,
      points: q.points,
      pointsEarned: isCorrect ? q.points : 0,
      explanation: q.explanation || '',
    };
  });
}

function formatSafeQuizMeta(quiz, totalPoints) {
  return {
    id: quiz.id,
    title: quiz.title,
    description: quiz.description,
    category: quiz.category,
    difficulty: quiz.difficulty,
    shareCode: quiz.shareCode,
    mode: quiz.mode,
    timeLimitSec: quiz.timeLimitSec,
    shuffleQuestions: quiz.shuffleQuestions,
    totalPoints,
    creator: quiz.creator || null,
  };
}

function formatAttemptSummary(attempt, questionCount, userName) {
  return {
    id: attempt.id,
    quizId: attempt.quizId,
    userId: attempt.userId,
    guestName: attempt.guestName,
    playerName: userName || attempt.guestName || 'Guest Player',
    score: attempt.score,
    totalPoints: attempt.totalPoints,
    percentage: roundOneDecimal(attempt.percentage),
    correctCount: attempt.correctCount,
    questionCount,
    maxStreak: attempt.maxStreak,
    timeTakenSec: attempt.timeTakenSec,
    startedAt: attempt.startedAt,
    completedAt: attempt.completedAt,
  };
}

export async function startAttempt(req, res, next) {
  try {
    const quizId = String(req.params.id || '').trim();
    if (!quizId) {
      return res.status(400).json({
        error: 'Validation Error',
        message: 'Quiz ID is required.',
      });
    }

    const quiz = await prisma.quiz.findUnique({
      where: { id: quizId },
      include: {
        questions: {
          orderBy: { order: 'asc' },
          select: {
            id: true,
            order: true,
            text: true,
            options: true,
            points: true,
          },
        },
        creator: {
          select: { id: true, name: true },
        },
      },
    });

    if (!quiz) {
      return res.status(404).json({
        error: 'Not Found',
        message: 'Quiz not found.',
      });
    }

    const isOwner = Boolean(req.user && req.user.id === quiz.creatorId);
    if (!quiz.isPublished && !isOwner) {
      return res.status(404).json({
        error: 'Not Found',
        message: 'Quiz not found.',
      });
    }

    if (quiz.questions.length === 0) {
      return res.status(400).json({
        error: 'Validation Error',
        message: 'This quiz has no questions available yet.',
      });
    }

    const orderedQuestions = quiz.shuffleQuestions
      ? shuffleArray(quiz.questions)
      : quiz.questions;

    const totalPoints = orderedQuestions.reduce((sum, q) => sum + q.points, 0);

    const rawGuestName =
      typeof req.body?.guestName === 'string' ? req.body.guestName.trim() : '';
    const guestName = req.user
      ? null
      : (rawGuestName || 'Guest Player').slice(0, 60);

    const attempt = await prisma.attempt.create({
      data: {
        quizId: quiz.id,
        userId: req.user?.id ?? null,
        guestName,
        totalPoints,
        startedAt: new Date(),
        completedAt: null,
      },
    });

    // Strictly return safe question fields ONLY (no correctIndex, no explanation)
    const safeQuestions = orderedQuestions.map((q, idx) => ({
      id: q.id,
      order: idx,
      text: q.text,
      options: q.options,
      points: q.points,
    }));

    return res.status(201).json({
      attemptId: attempt.id,
      startedAt: attempt.startedAt,
      timeLimitSec: quiz.timeLimitSec,
      mode: quiz.mode,
      playerName: req.user?.name || guestName || 'Guest Player',
      quiz: formatSafeQuizMeta(quiz, totalPoints),
      questions: safeQuestions,
    });
  } catch (error) {
    return next(error);
  }
}

export async function checkAnswer(req, res, next) {
  try {
    const attemptId = String(req.params.attemptId || '').trim();
    const questionId =
      typeof req.body?.questionId === 'string' ? req.body.questionId.trim() : '';
    const selectedIndex = Number(req.body?.selectedIndex);

    if (!questionId) {
      return res.status(400).json({
        error: 'Validation Error',
        message: 'questionId is required.',
      });
    }

    if (!Number.isInteger(selectedIndex) || selectedIndex < 0 || selectedIndex > 3) {
      return res.status(400).json({
        error: 'Validation Error',
        message: 'selectedIndex must be an integer between 0 and 3.',
      });
    }

    const attempt = await prisma.attempt.findUnique({
      where: { id: attemptId },
      include: {
        quiz: {
          select: { id: true, mode: true },
        },
      },
    });

    if (!attempt) {
      return res.status(404).json({
        error: 'Not Found',
        message: 'Attempt not found.',
      });
    }

    if (attempt.completedAt) {
      return res.status(409).json({
        error: 'Conflict',
        message: 'This attempt has already been submitted.',
      });
    }

    if (attempt.userId && attempt.userId !== req.user?.id) {
      return res.status(403).json({
        error: 'Forbidden',
        message: 'You do not have permission to access this attempt.',
      });
    }

    if (attempt.quiz.mode === QuizMode.EXAM) {
      return res.status(403).json({
        error: 'Forbidden',
        message:
          'Instant answer checking is disabled in Exam Mode. Submit your quiz to view results.',
      });
    }

    const question = await prisma.question.findFirst({
      where: { id: questionId, quizId: attempt.quizId },
      select: {
        id: true,
        correctIndex: true,
        points: true,
        explanation: true,
      },
    });

    if (!question) {
      return res.status(404).json({
        error: 'Not Found',
        message: 'Question not found for this quiz attempt.',
      });
    }

    const isCorrect = selectedIndex === question.correctIndex;

    return res.status(200).json({
      questionId: question.id,
      selectedIndex,
      isCorrect,
      correctIndex: question.correctIndex,
      explanation: question.explanation || '',
      pointsEarned: isCorrect ? question.points : 0,
    });
  } catch (error) {
    return next(error);
  }
}

export async function submitAttempt(req, res, next) {
  try {
    const attemptId = String(req.params.attemptId || '').trim();
    const submittedAnswers = Array.isArray(req.body?.answers)
      ? req.body.answers
      : [];

    const attempt = await prisma.attempt.findUnique({
      where: { id: attemptId },
      include: {
        user: { select: { name: true } },
        quiz: {
          include: {
            creator: { select: { id: true, name: true } },
            questions: {
              orderBy: { order: 'asc' },
            },
          },
        },
      },
    });

    if (!attempt) {
      return res.status(404).json({
        error: 'Not Found',
        message: 'Attempt not found.',
      });
    }

    if (attempt.completedAt) {
      return res.status(409).json({
        error: 'Conflict',
        message: 'This attempt has already been submitted.',
      });
    }

    if (attempt.userId && attempt.userId !== req.user?.id) {
      return res.status(403).json({
        error: 'Forbidden',
        message: 'You do not have permission to submit this attempt.',
      });
    }

    const questions = attempt.quiz.questions;
    const questionById = new Map(questions.map((q) => [q.id, q]));

    // Build submission map while preserving the presented order
    const submittedMap = new Map();
    const orderedIds = [];
    for (const entry of submittedAnswers) {
      const qId = typeof entry?.questionId === 'string' ? entry.questionId.trim() : '';
      if (!qId || !questionById.has(qId) || submittedMap.has(qId)) continue;

      const rawIdx = entry.selectedIndex;
      const selectedIndex =
        rawIdx === null || rawIdx === undefined || rawIdx === ''
          ? null
          : Number(rawIdx);

      const normalizedIdx =
        selectedIndex !== null &&
        Number.isInteger(selectedIndex) &&
        selectedIndex >= 0 &&
        selectedIndex <= 3
          ? selectedIndex
          : null;

      submittedMap.set(qId, normalizedIdx);
      orderedIds.push(qId);
    }

    // Append any unanswered/omitted questions
    for (const q of questions) {
      if (!submittedMap.has(q.id)) {
        submittedMap.set(q.id, null);
        orderedIds.push(q.id);
      }
    }

    let score = 0;
    let totalPoints = 0;
    let correctCount = 0;
    let currentStreak = 0;
    let maxStreak = 0;
    const gradedAnswers = [];
    const review = [];

    orderedIds.forEach((qId, idx) => {
      const q = questionById.get(qId);
      const selectedIndex = submittedMap.get(qId) ?? null;
      const isCorrect = selectedIndex !== null && selectedIndex === q.correctIndex;
      const pointsEarned = isCorrect ? q.points : 0;

      totalPoints += q.points;
      if (isCorrect) {
        score += q.points;
        correctCount += 1;
        currentStreak += 1;
        if (currentStreak > maxStreak) maxStreak = currentStreak;
      } else {
        currentStreak = 0;
      }

      gradedAnswers.push({
        questionId: q.id,
        order: idx,
        selectedIndex,
        correctIndex: q.correctIndex,
        isCorrect,
        pointsEarned,
      });

      review.push({
        questionId: q.id,
        order: idx,
        text: q.text,
        options: q.options,
        selectedIndex,
        correctIndex: q.correctIndex,
        isCorrect,
        points: q.points,
        pointsEarned,
        explanation: q.explanation || '',
      });
    });

    const percentage =
      totalPoints > 0 ? roundOneDecimal((score / totalPoints) * 100) : 0;
    const completedAt = new Date();
    const rawElapsedSec = Math.round(
      (completedAt.getTime() - new Date(attempt.startedAt).getTime()) / 1000
    );
    const timeTakenSec = Math.min(
      Math.max(rawElapsedSec, 1),
      attempt.quiz.timeLimitSec
    );

    const updated = await prisma.attempt.update({
      where: { id: attempt.id },
      data: {
        answers: gradedAnswers,
        score,
        totalPoints,
        percentage,
        correctCount,
        maxStreak,
        timeTakenSec,
        completedAt,
      },
      include: {
        user: { select: { name: true } },
      },
    });

    return res.status(200).json({
      attempt: formatAttemptSummary(
        updated,
        questions.length,
        updated.user?.name
      ),
      quiz: formatSafeQuizMeta(attempt.quiz, totalPoints),
      review,
    });
  } catch (error) {
    return next(error);
  }
}

export async function getAttemptById(req, res, next) {
  try {
    const attemptId = String(req.params.attemptId || '').trim();
    const attempt = await prisma.attempt.findUnique({
      where: { id: attemptId },
      include: {
        user: { select: { name: true } },
        quiz: {
          include: {
            creator: { select: { id: true, name: true } },
            questions: {
              orderBy: { order: 'asc' },
            },
          },
        },
      },
    });

    if (!attempt) {
      return res.status(404).json({
        error: 'Not Found',
        message: 'Attempt not found.',
      });
    }

    if (!attempt.completedAt) {
      return res.status(400).json({
        error: 'Bad Request',
        message: 'This attempt has not been submitted yet.',
      });
    }

    const totalPoints =
      attempt.totalPoints ||
      attempt.quiz.questions.reduce((sum, q) => sum + q.points, 0);

    return res.status(200).json({
      attempt: formatAttemptSummary(
        attempt,
        attempt.quiz.questions.length,
        attempt.user?.name
      ),
      quiz: formatSafeQuizMeta(attempt.quiz, totalPoints),
      review: buildReviewFromAttempt(attempt, attempt.quiz.questions),
    });
  } catch (error) {
    return next(error);
  }
}

export async function listMyAttempts(req, res, next) {
  try {
    const attempts = await prisma.attempt.findMany({
      where: {
        userId: req.user.id,
        completedAt: { not: null },
      },
      orderBy: { completedAt: 'desc' },
      select: {
        id: true,
        score: true,
        totalPoints: true,
        percentage: true,
        correctCount: true,
        maxStreak: true,
        timeTakenSec: true,
        startedAt: true,
        completedAt: true,
        quiz: {
          select: {
            id: true,
            title: true,
            category: true,
            difficulty: true,
            mode: true,
            shareCode: true,
            _count: {
              select: { questions: true },
            },
          },
        },
      },
    });

    const totalCompleted = attempts.length;
    const averagePercentage =
      totalCompleted > 0
        ? roundOneDecimal(
            attempts.reduce((sum, a) => sum + a.percentage, 0) / totalCompleted
          )
        : 0;
    const bestPercentage =
      totalCompleted > 0
        ? roundOneDecimal(Math.max(...attempts.map((a) => a.percentage)))
        : 0;
    const bestStreak =
      totalCompleted > 0 ? Math.max(...attempts.map((a) => a.maxStreak)) : 0;

    return res.status(200).json({
      summary: {
        totalCompleted,
        averagePercentage,
        bestPercentage,
        bestStreak,
      },
      attempts: attempts.map((attempt) => ({
        attemptId: attempt.id,
        score: attempt.score,
        totalPoints: attempt.totalPoints,
        percentage: roundOneDecimal(attempt.percentage),
        correctCount: attempt.correctCount,
        questionCount: attempt.quiz._count.questions,
        maxStreak: attempt.maxStreak,
        timeTakenSec: attempt.timeTakenSec,
        startedAt: attempt.startedAt,
        completedAt: attempt.completedAt,
        quiz: {
          id: attempt.quiz.id,
          title: attempt.quiz.title,
          category: attempt.quiz.category,
          difficulty: attempt.quiz.difficulty,
          mode: attempt.quiz.mode,
          shareCode: attempt.quiz.shareCode,
        },
      })),
    });
  } catch (error) {
    return next(error);
  }
}
