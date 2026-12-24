import { Difficulty, QuizMode } from '@prisma/client';

const VALID_DIFFICULTIES = new Set(Object.values(Difficulty));
const VALID_MODES = new Set(Object.values(QuizMode));

export function validateQuizPayload(body) {
  const errors = [];

  const title = typeof body?.title === 'string' ? body.title.trim() : '';
  const description =
    typeof body?.description === 'string' ? body.description.trim() : '';
  const category = typeof body?.category === 'string' ? body.category.trim() : '';
  const rawDifficulty =
    typeof body?.difficulty === 'string' ? body.difficulty.trim() : '';
  const rawMode =
    typeof body?.mode === 'string' ? body.mode.trim().toUpperCase() : 'PRACTICE';
  const timeLimitSec = Number(body?.timeLimitSec);
  const shuffleQuestions = Boolean(body?.shuffleQuestions);
  const isPublished =
    body?.isPublished === undefined ? true : Boolean(body.isPublished);

  if (title.length < 3 || title.length > 120) {
    errors.push('Quiz title must be between 3 and 120 characters.');
  }

  if (description.length < 10 || description.length > 500) {
    errors.push('Quiz description must be between 10 and 500 characters.');
  }

  if (category.length < 2 || category.length > 50) {
    errors.push('Category must be between 2 and 50 characters.');
  }

  const matchedDifficulty = [...VALID_DIFFICULTIES].find(
    (d) => d.toLowerCase() === rawDifficulty.toLowerCase()
  );
  if (!matchedDifficulty) {
    errors.push('Difficulty must be one of: Easy, Medium, Hard.');
  }

  if (!VALID_MODES.has(rawMode)) {
    errors.push('Mode must be either PRACTICE or EXAM.');
  }

  if (!Number.isInteger(timeLimitSec) || timeLimitSec < 30 || timeLimitSec > 7200) {
    errors.push('Time limit must be an integer between 30 and 7200 seconds.');
  }

  const rawQuestions = body?.questions;
  const questions = [];

  if (!Array.isArray(rawQuestions) || rawQuestions.length < 1) {
    errors.push('At least 1 question is required.');
  } else {
    rawQuestions.forEach((q, idx) => {
      const label = `Question ${idx + 1}`;
      const text = typeof q?.text === 'string' ? q.text.trim() : '';
      if (text.length < 3) {
        errors.push(`${label}: question text must be at least 3 characters.`);
      }

      const rawOptions = q?.options;
      let options = [];
      if (!Array.isArray(rawOptions) || rawOptions.length !== 4) {
        errors.push(`${label}: must provide exactly 4 options.`);
      } else {
        options = rawOptions.map((opt) =>
          typeof opt === 'string' ? opt.trim() : ''
        );
        if (options.some((opt) => opt.length === 0)) {
          errors.push(`${label}: all 4 options must be non-empty.`);
        }
      }

      const correctIndex = Number(q?.correctIndex);
      if (!Number.isInteger(correctIndex) || correctIndex < 0 || correctIndex > 3) {
        errors.push(`${label}: correctIndex must be an integer from 0 to 3.`);
      }

      const points = q?.points === undefined ? 10 : Number(q.points);
      if (!Number.isInteger(points) || points < 1 || points > 1000) {
        errors.push(`${label}: points must be a whole number >= 1.`);
      }

      const explanation =
        typeof q?.explanation === 'string' && q.explanation.trim().length > 0
          ? q.explanation.trim()
          : null;

      questions.push({
        order: idx,
        text,
        options,
        correctIndex,
        points,
        explanation,
      });
    });
  }

  if (errors.length > 0) {
    return { valid: false, errors };
  }

  return {
    valid: true,
    data: {
      title,
      description,
      category,
      difficulty: matchedDifficulty,
      mode: rawMode,
      timeLimitSec,
      shuffleQuestions,
      isPublished,
      questions,
    },
  };
}
