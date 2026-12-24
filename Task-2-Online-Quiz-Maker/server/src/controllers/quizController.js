import { Difficulty, QuizMode } from '@prisma/client';
import { prisma } from '../config/db.js';
import { validateQuizPayload } from '../utils/quizValidation.js';
import { generateUniqueShareCode } from '../utils/shareCode.js';

const VALID_DIFFICULTIES = new Set(Object.values(Difficulty));
const VALID_MODES = new Set(Object.values(QuizMode));

function formatQuizSummary(quiz, totalPointsMap) {
  const questionCount = quiz._count?.questions ?? 0;
  const attemptCount = quiz._count?.attempts ?? 0;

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
    isPublished: quiz.isPublished,
    createdAt: quiz.createdAt,
    updatedAt: quiz.updatedAt,
    creator: quiz.creator,
    _count: {
      questions: questionCount,
      attempts: attemptCount,
    },
    questionCount,
    attemptCount,
    totalPoints: totalPointsMap.get(quiz.id) ?? 0,
  };
}

async function getTotalPointsByQuizIds(quizIds) {
  const map = new Map();
  if (!quizIds.length) return map;

  const grouped = await prisma.question.groupBy({
    by: ['quizId'],
    where: { quizId: { in: quizIds } },
    _sum: { points: true },
  });

  for (const row of grouped) {
    map.set(row.quizId, row._sum.points ?? 0);
  }
  return map;
}

const QUIZ_SUMMARY_SELECT = {
  id: true,
  title: true,
  description: true,
  category: true,
  difficulty: true,
  shareCode: true,
  mode: true,
  timeLimitSec: true,
  shuffleQuestions: true,
  isPublished: true,
  createdAt: true,
  updatedAt: true,
  creator: {
    select: {
      id: true,
      name: true,
    },
  },
  _count: {
    select: {
      questions: true,
      attempts: true,
    },
  },
};

export async function getCategories(_req, res, next) {
  try {
    const [groupedCategories, totalQuizzes, totalQuestions, totalAttempts] =
      await Promise.all([
        prisma.quiz.groupBy({
          by: ['category'],
          where: { isPublished: true },
          _count: { _all: true },
          orderBy: { category: 'asc' },
        }),
        prisma.quiz.count({ where: { isPublished: true } }),
        prisma.question.count({
          where: { quiz: { isPublished: true } },
        }),
        prisma.attempt.count({
          where: { quiz: { isPublished: true } },
        }),
      ]);

    const categories = groupedCategories
      .map((entry) => ({
        name: entry.category,
        count: entry._count._all,
      }))
      .sort((a, b) => b.count - a.count || a.name.localeCompare(b.name));

    return res.status(200).json({
      categories,
      stats: {
        totalQuizzes,
        totalQuestions,
        totalAttempts,
      },
    });
  } catch (error) {
    return next(error);
  }
}

export async function getQuizByShareCode(req, res, next) {
  try {
    const normalizedCode = String(req.params.shareCode || '')
      .trim()
      .toUpperCase();

    if (!normalizedCode) {
      return res.status(400).json({
        error: 'Validation Error',
        message: 'Share code is required.',
      });
    }

    const quiz = await prisma.quiz.findFirst({
      where: {
        shareCode: normalizedCode,
        isPublished: true,
      },
      select: QUIZ_SUMMARY_SELECT,
    });

    if (!quiz) {
      return res.status(404).json({
        error: 'Not Found',
        message: `No published quiz found with code "${normalizedCode}".`,
      });
    }

    const totalPointsMap = await getTotalPointsByQuizIds([quiz.id]);
    return res.status(200).json({
      quiz: formatQuizSummary(quiz, totalPointsMap),
    });
  } catch (error) {
    return next(error);
  }
}

export async function listMyQuizzes(req, res, next) {
  try {
    const quizzes = await prisma.quiz.findMany({
      where: { creatorId: req.user.id },
      orderBy: [{ updatedAt: 'desc' }, { createdAt: 'desc' }],
      select: QUIZ_SUMMARY_SELECT,
    });

    const totalPointsMap = await getTotalPointsByQuizIds(quizzes.map((q) => q.id));
    const formatted = quizzes.map((quiz) => formatQuizSummary(quiz, totalPointsMap));

    return res.status(200).json({
      quizzes: formatted,
      total: formatted.length,
    });
  } catch (error) {
    return next(error);
  }
}

export async function listQuizzes(req, res, next) {
  try {
    const search = typeof req.query.search === 'string' ? req.query.search.trim() : '';
    const category =
      typeof req.query.category === 'string' ? req.query.category.trim() : '';
    const rawDifficulty =
      typeof req.query.difficulty === 'string' ? req.query.difficulty.trim() : '';
    const rawMode =
      typeof req.query.mode === 'string' ? req.query.mode.trim().toUpperCase() : '';
    const sort =
      typeof req.query.sort === 'string'
        ? req.query.sort.trim().toLowerCase()
        : 'popular';
    const featured = String(req.query.featured || '').toLowerCase() === 'true';

    const where = { isPublished: true };

    if (search) {
      where.OR = [
        { title: { contains: search, mode: 'insensitive' } },
        { description: { contains: search, mode: 'insensitive' } },
        { category: { contains: search, mode: 'insensitive' } },
        { shareCode: { contains: search, mode: 'insensitive' } },
      ];
    }

    if (category && category.toLowerCase() !== 'all') {
      where.category = { equals: category, mode: 'insensitive' };
    }

    if (rawDifficulty && rawDifficulty.toLowerCase() !== 'all') {
      const matchedDifficulty = [...VALID_DIFFICULTIES].find(
        (item) => item.toLowerCase() === rawDifficulty.toLowerCase()
      );
      if (!matchedDifficulty) {
        return res.status(400).json({
          error: 'Validation Error',
          message: `Invalid difficulty "${rawDifficulty}". Expected one of: Easy, Medium, Hard.`,
        });
      }
      where.difficulty = matchedDifficulty;
    }

    if (rawMode && rawMode !== 'ALL') {
      if (!VALID_MODES.has(rawMode)) {
        return res.status(400).json({
          error: 'Validation Error',
          message: `Invalid mode "${rawMode}". Expected one of: PRACTICE, EXAM.`,
        });
      }
      where.mode = rawMode;
    }

    let orderBy;
    if (sort === 'newest') {
      orderBy = [{ createdAt: 'desc' }, { title: 'asc' }];
    } else if (sort === 'shortest') {
      orderBy = [{ timeLimitSec: 'asc' }, { title: 'asc' }];
    } else {
      orderBy = [{ attempts: { _count: 'desc' } }, { createdAt: 'desc' }];
    }

    const quizzes = await prisma.quiz.findMany({
      where,
      orderBy,
      ...(featured ? { take: 6 } : {}),
      select: QUIZ_SUMMARY_SELECT,
    });

    const totalPointsMap = await getTotalPointsByQuizIds(quizzes.map((q) => q.id));
    const formatted = quizzes.map((quiz) => formatQuizSummary(quiz, totalPointsMap));

    return res.status(200).json({
      quizzes: formatted,
      total: formatted.length,
    });
  } catch (error) {
    return next(error);
  }
}

export async function getQuizById(req, res, next) {
  try {
    const id = String(req.params.id || '').trim();
    if (!id) {
      return res.status(400).json({
        error: 'Validation Error',
        message: 'Quiz ID is required.',
      });
    }

    const quiz = await prisma.quiz.findUnique({
      where: { id },
      select: {
        ...QUIZ_SUMMARY_SELECT,
        creatorId: true,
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

    const [totalPointsMap, attemptAgg, topAttempts] = await Promise.all([
      getTotalPointsByQuizIds([quiz.id]),
      prisma.attempt.aggregate({
        where: { quizId: quiz.id, completedAt: { not: null } },
        _avg: { percentage: true, score: true },
        _count: { _all: true },
      }),
      prisma.attempt.findMany({
        where: { quizId: quiz.id, completedAt: { not: null } },
        orderBy: [{ score: 'desc' }, { timeTakenSec: 'asc' }],
        take: 3,
        select: {
          id: true,
          score: true,
          totalPoints: true,
          percentage: true,
          timeTakenSec: true,
          guestName: true,
          completedAt: true,
          user: {
            select: {
              name: true,
            },
          },
        },
      }),
    ]);

    const summary = formatQuizSummary(quiz, totalPointsMap);
    const averagePercentage =
      attemptAgg._avg.percentage !== null
        ? Math.round(attemptAgg._avg.percentage * 10) / 10
        : null;

    return res.status(200).json({
      quiz: {
        ...summary,
        averagePercentage,
        completedAttemptCount: attemptAgg._count._all,
        topScores: topAttempts.map((attempt, index) => ({
          rank: index + 1,
          id: attempt.id,
          playerName: attempt.user?.name || attempt.guestName || 'Guest Player',
          score: attempt.score,
          totalPoints: attempt.totalPoints,
          percentage: Math.round(attempt.percentage * 10) / 10,
          timeTakenSec: attempt.timeTakenSec,
          completedAt: attempt.completedAt,
        })),
      },
    });
  } catch (error) {
    return next(error);
  }
}

export async function getQuizForEdit(req, res, next) {
  try {
    const id = String(req.params.id || '').trim();
    const quiz = await prisma.quiz.findUnique({
      where: { id },
      include: {
        questions: {
          orderBy: { order: 'asc' },
        },
        creator: {
          select: { id: true, name: true },
        },
        _count: {
          select: { questions: true, attempts: true },
        },
      },
    });

    if (!quiz) {
      return res.status(404).json({
        error: 'Not Found',
        message: 'Quiz not found.',
      });
    }

    if (quiz.creatorId !== req.user.id) {
      return res.status(403).json({
        error: 'Forbidden',
        message: 'You do not have permission to edit this quiz.',
      });
    }

    const totalPoints = quiz.questions.reduce((sum, q) => sum + q.points, 0);

    return res.status(200).json({
      quiz: {
        id: quiz.id,
        title: quiz.title,
        description: quiz.description,
        category: quiz.category,
        difficulty: quiz.difficulty,
        shareCode: quiz.shareCode,
        mode: quiz.mode,
        timeLimitSec: quiz.timeLimitSec,
        shuffleQuestions: quiz.shuffleQuestions,
        isPublished: quiz.isPublished,
        createdAt: quiz.createdAt,
        updatedAt: quiz.updatedAt,
        creator: quiz.creator,
        questionCount: quiz._count.questions,
        attemptCount: quiz._count.attempts,
        totalPoints,
        questions: quiz.questions.map((q) => ({
          id: q.id,
          order: q.order,
          text: q.text,
          options: q.options,
          correctIndex: q.correctIndex,
          points: q.points,
          explanation: q.explanation || '',
        })),
      },
    });
  } catch (error) {
    return next(error);
  }
}

export async function createQuiz(req, res, next) {
  try {
    const validation = validateQuizPayload(req.body);
    if (!validation.valid) {
      return res.status(400).json({
        error: 'Validation Error',
        message: validation.errors[0],
        errors: validation.errors,
      });
    }

    const { questions, ...quizFields } = validation.data;

    const created = await prisma.$transaction(async (tx) => {
      const shareCode = await generateUniqueShareCode(tx);
      return tx.quiz.create({
        data: {
          ...quizFields,
          shareCode,
          creatorId: req.user.id,
          questions: {
            create: questions.map((q, idx) => ({
              order: idx,
              text: q.text,
              options: q.options,
              correctIndex: q.correctIndex,
              points: q.points,
              explanation: q.explanation,
            })),
          },
        },
        include: {
          questions: {
            orderBy: { order: 'asc' },
          },
          creator: {
            select: { id: true, name: true },
          },
          _count: {
            select: { questions: true, attempts: true },
          },
        },
      });
    });

    const totalPoints = created.questions.reduce((sum, q) => sum + q.points, 0);

    return res.status(201).json({
      quiz: {
        ...created,
        questionCount: created._count.questions,
        attemptCount: created._count.attempts,
        totalPoints,
      },
    });
  } catch (error) {
    return next(error);
  }
}

export async function updateQuiz(req, res, next) {
  try {
    const id = String(req.params.id || '').trim();
    const existing = await prisma.quiz.findUnique({
      where: { id },
      select: { id: true, creatorId: true },
    });

    if (!existing) {
      return res.status(404).json({
        error: 'Not Found',
        message: 'Quiz not found.',
      });
    }

    if (existing.creatorId !== req.user.id) {
      return res.status(403).json({
        error: 'Forbidden',
        message: 'You do not have permission to update this quiz.',
      });
    }

    const validation = validateQuizPayload(req.body);
    if (!validation.valid) {
      return res.status(400).json({
        error: 'Validation Error',
        message: validation.errors[0],
        errors: validation.errors,
      });
    }

    const { questions, ...quizFields } = validation.data;

    const updated = await prisma.$transaction(async (tx) => {
      await tx.question.deleteMany({ where: { quizId: id } });
      return tx.quiz.update({
        where: { id },
        data: {
          ...quizFields,
          questions: {
            create: questions.map((q, idx) => ({
              order: idx,
              text: q.text,
              options: q.options,
              correctIndex: q.correctIndex,
              points: q.points,
              explanation: q.explanation,
            })),
          },
        },
        include: {
          questions: {
            orderBy: { order: 'asc' },
          },
          creator: {
            select: { id: true, name: true },
          },
          _count: {
            select: { questions: true, attempts: true },
          },
        },
      });
    });

    const totalPoints = updated.questions.reduce((sum, q) => sum + q.points, 0);

    return res.status(200).json({
      quiz: {
        ...updated,
        questionCount: updated._count.questions,
        attemptCount: updated._count.attempts,
        totalPoints,
      },
    });
  } catch (error) {
    return next(error);
  }
}

export async function togglePublishQuiz(req, res, next) {
  try {
    const id = String(req.params.id || '').trim();
    const existing = await prisma.quiz.findUnique({
      where: { id },
      select: { id: true, creatorId: true, isPublished: true },
    });

    if (!existing) {
      return res.status(404).json({
        error: 'Not Found',
        message: 'Quiz not found.',
      });
    }

    if (existing.creatorId !== req.user.id) {
      return res.status(403).json({
        error: 'Forbidden',
        message: 'You do not have permission to update this quiz.',
      });
    }

    const nextState =
      typeof req.body?.isPublished === 'boolean'
        ? req.body.isPublished
        : !existing.isPublished;

    const updated = await prisma.quiz.update({
      where: { id },
      data: { isPublished: nextState },
      select: QUIZ_SUMMARY_SELECT,
    });

    const totalPointsMap = await getTotalPointsByQuizIds([updated.id]);
    return res.status(200).json({
      quiz: formatQuizSummary(updated, totalPointsMap),
    });
  } catch (error) {
    return next(error);
  }
}

export async function deleteQuiz(req, res, next) {
  try {
    const id = String(req.params.id || '').trim();
    const existing = await prisma.quiz.findUnique({
      where: { id },
      select: { id: true, creatorId: true, title: true },
    });

    if (!existing) {
      return res.status(404).json({
        error: 'Not Found',
        message: 'Quiz not found.',
      });
    }

    if (existing.creatorId !== req.user.id) {
      return res.status(403).json({
        error: 'Forbidden',
        message: 'You do not have permission to delete this quiz.',
      });
    }

    await prisma.quiz.delete({ where: { id } });

    return res.status(200).json({
      message: `Quiz "${existing.title}" deleted successfully.`,
      deletedId: id,
    });
  } catch (error) {
    return next(error);
  }
}

function roundOneDecimal(value) {
  return Math.round(value * 10) / 10;
}

export async function getQuizLeaderboard(req, res, next) {
  try {
    const id = String(req.params.id || '').trim();
    const quiz = await prisma.quiz.findUnique({
      where: { id },
      select: { id: true, isPublished: true, creatorId: true },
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

    const [totalCompleted, topAttempts, questionCount] = await Promise.all([
      prisma.attempt.count({
        where: { quizId: quiz.id, completedAt: { not: null } },
      }),
      prisma.attempt.findMany({
        where: { quizId: quiz.id, completedAt: { not: null } },
        orderBy: [
          { score: 'desc' },
          { timeTakenSec: 'asc' },
          { completedAt: 'asc' },
        ],
        take: 10,
        select: {
          id: true,
          userId: true,
          guestName: true,
          score: true,
          totalPoints: true,
          percentage: true,
          correctCount: true,
          maxStreak: true,
          timeTakenSec: true,
          completedAt: true,
          user: { select: { name: true } },
        },
      }),
      prisma.question.count({ where: { quizId: quiz.id } }),
    ]);

    const entries = topAttempts.map((attempt, index) => ({
      rank: index + 1,
      attemptId: attempt.id,
      playerName: attempt.user?.name || attempt.guestName || 'Guest Player',
      isGuest: !attempt.userId,
      userId: attempt.userId,
      score: attempt.score,
      totalPoints: attempt.totalPoints,
      percentage: roundOneDecimal(attempt.percentage),
      correctCount: attempt.correctCount,
      questionCount,
      maxStreak: attempt.maxStreak,
      timeTakenSec: attempt.timeTakenSec,
      completedAt: attempt.completedAt,
    }));

    return res.status(200).json({
      quizId: quiz.id,
      totalCompleted,
      entries,
    });
  } catch (error) {
    return next(error);
  }
}

export async function getQuizAnalytics(req, res, next) {
  try {
    const id = String(req.params.id || '').trim();
    const quiz = await prisma.quiz.findUnique({
      where: { id },
      select: {
        id: true,
        title: true,
        shareCode: true,
        creatorId: true,
        category: true,
        difficulty: true,
        mode: true,
        questions: {
          orderBy: { order: 'asc' },
          select: {
            id: true,
            order: true,
            text: true,
            points: true,
            correctIndex: true,
          },
        },
      },
    });

    if (!quiz) {
      return res.status(404).json({
        error: 'Not Found',
        message: 'Quiz not found.',
      });
    }

    if (quiz.creatorId !== req.user.id) {
      return res.status(403).json({
        error: 'Forbidden',
        message: 'You do not have permission to view analytics for this quiz.',
      });
    }

    const attempts = await prisma.attempt.findMany({
      where: { quizId: quiz.id },
      select: {
        score: true,
        totalPoints: true,
        percentage: true,
        timeTakenSec: true,
        answers: true,
        completedAt: true,
      },
    });

    const totalStarts = attempts.length;
    const completed = attempts.filter((a) => a.completedAt !== null);
    const completedCount = completed.length;

    const completionRate =
      totalStarts > 0 ? roundOneDecimal((completedCount / totalStarts) * 100) : 0;

    const averageScore =
      completedCount > 0
        ? roundOneDecimal(
            completed.reduce((sum, a) => sum + a.score, 0) / completedCount
          )
        : 0;
    const averagePercentage =
      completedCount > 0
        ? roundOneDecimal(
            completed.reduce((sum, a) => sum + a.percentage, 0) / completedCount
          )
        : 0;
    const averageTimeSec =
      completedCount > 0
        ? Math.round(
            completed.reduce((sum, a) => sum + a.timeTakenSec, 0) / completedCount
          )
        : 0;
    const highestScore =
      completedCount > 0 ? Math.max(...completed.map((a) => a.score)) : 0;
    const passedCount = completed.filter((a) => a.percentage >= 70).length;
    const passRate =
      completedCount > 0
        ? roundOneDecimal((passedCount / completedCount) * 100)
        : 0;

    // Aggregate per-question accuracy safely from graded answers JSON
    const statsByQId = new Map(
      quiz.questions.map((q) => [
        q.id,
        {
          questionId: q.id,
          order: q.order,
          text: q.text,
          answeredCount: 0,
          correctCount: 0,
          accuracyPct: 0,
        },
      ])
    );
    const questionById = new Map(quiz.questions.map((q) => [q.id, q]));

    for (const attempt of completed) {
      const answerList = Array.isArray(attempt.answers) ? attempt.answers : [];
      for (const ans of answerList) {
        if (!ans || typeof ans !== 'object') continue;
        const stat = statsByQId.get(ans.questionId);
        const question = questionById.get(ans.questionId);
        if (!stat || !question) continue;

        stat.answeredCount += 1;
        const isCorrect =
          typeof ans.isCorrect === 'boolean'
            ? ans.isCorrect
            : Number.isInteger(ans.selectedIndex) &&
              ans.selectedIndex === question.correctIndex;
        if (isCorrect) {
          stat.correctCount += 1;
        }
      }
    }

    const questionStats = quiz.questions.map((q) => {
      const stat = statsByQId.get(q.id);
      const accuracyPct =
        stat.answeredCount > 0
          ? roundOneDecimal((stat.correctCount / stat.answeredCount) * 100)
          : 0;
      return { ...stat, accuracyPct };
    });

    const answeredStats = questionStats.filter((s) => s.answeredCount > 0);
    let hardestQuestion = null;
    let easiestQuestion = null;

    if (completedCount > 0 && answeredStats.length > 0) {
      hardestQuestion = answeredStats.reduce((min, cur) =>
        cur.accuracyPct < min.accuracyPct ? cur : min
      );
      easiestQuestion = answeredStats.reduce((max, cur) =>
        cur.accuracyPct > max.accuracyPct ? cur : max
      );
    }

    const totalPoints = quiz.questions.reduce((sum, q) => sum + q.points, 0);

    return res.status(200).json({
      quiz: {
        id: quiz.id,
        title: quiz.title,
        shareCode: quiz.shareCode,
        category: quiz.category,
        difficulty: quiz.difficulty,
        mode: quiz.mode,
        totalPoints,
        questionCount: quiz.questions.length,
      },
      metrics: {
        totalStarts,
        completedCount,
        completionRate,
        averageScore,
        averagePercentage,
        averageTimeSec,
        highestScore,
        passRate,
      },
      questionStats,
      hardestQuestion,
      easiestQuestion,
    });
  } catch (error) {
    return next(error);
  }
}
