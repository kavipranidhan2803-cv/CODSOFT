import bcrypt from 'bcryptjs';
import { PrismaClient, Difficulty, QuizMode } from '@prisma/client';
import dotenv from 'dotenv';

dotenv.config();

const prisma = new PrismaClient();
const shouldReset = process.argv.includes('--reset');

const DEMO_USERS = [
  {
    name: 'Demo Creator',
    email: 'demo@quizmaker.com',
    passwordPlain: 'Demo@123',
  },
  {
    name: 'Alex Rivera',
    email: 'alex@quizmaker.com',
    passwordPlain: 'Demo@123',
  },
];

const QUIZZES_DATA = [
  {
    title: 'JavaScript Fundamentals',
    description:
      'Test your core JavaScript knowledge including scoping, types, coercion, equality, and array helpers.',
    category: 'JavaScript',
    difficulty: Difficulty.Easy,
    shareCode: 'QZ-JS01',
    mode: QuizMode.PRACTICE,
    timeLimitSec: 180,
    shuffleQuestions: false,
    isPublished: true,
    questions: [
      {
        order: 1,
        text: 'Which keyword declares a block-scoped variable that can be reassigned?',
        options: ['var', 'let', 'const', 'function'],
        correctIndex: 1,
        points: 10,
        explanation:
          '`let` is block-scoped and allows reassignment, whereas `const` cannot be reassigned and `var` is function-scoped.',
      },
      {
        order: 2,
        text: 'What does `typeof null` return in JavaScript?',
        options: ['"null"', '"undefined"', '"object"', '"boolean"'],
        correctIndex: 2,
        points: 10,
        explanation:
          'Due to a historical quirk from the first version of JavaScript, `typeof null` evaluates to `"object"`.',
      },
      {
        order: 3,
        text: 'Which array method creates a new array containing only elements that pass a test function?',
        options: ['map()', 'filter()', 'reduce()', 'forEach()'],
        correctIndex: 1,
        points: 10,
        explanation:
          '`Array.prototype.filter()` returns a shallow copy containing only the items for which the predicate returns truthy.',
      },
      {
        order: 4,
        text: 'What is the result of `"5" + 3` in JavaScript?',
        options: ['8', '"53"', 'NaN', 'TypeError'],
        correctIndex: 1,
        points: 10,
        explanation:
          'When either operand of `+` is a string, JavaScript coerces the other operand to a string and concatenates them.',
      },
      {
        order: 5,
        text: 'Which operator checks both value and type equality without type coercion?',
        options: ['==', '=', '===', '!='],
        correctIndex: 2,
        points: 10,
        explanation:
          'The strict equality operator (`===`) compares both value and data type without performing implicit coercion.',
      },
    ],
  },
  {
    title: 'React & Tailwind Mastery',
    description:
      'Level up on modern React hooks, reconciliation, state updates, and Tailwind CSS v4 utilities.',
    category: 'Frontend',
    difficulty: Difficulty.Medium,
    shareCode: 'QZ-RX02',
    mode: QuizMode.PRACTICE,
    timeLimitSec: 240,
    shuffleQuestions: false,
    isPublished: true,
    questions: [
      {
        order: 1,
        text: 'Which React hook runs side effects after rendering and can return a cleanup function?',
        options: ['useMemo', 'useRef', 'useEffect', 'useReducer'],
        correctIndex: 2,
        points: 15,
        explanation:
          '`useEffect` synchronizes components with external systems and runs its optional cleanup function before re-running or unmounting.',
      },
      {
        order: 2,
        text: 'Why should list items in React have a stable, unique `key` prop?',
        options: [
          'To apply CSS grid alignment automatically',
          'To help React identify changed, added, or removed items during reconciliation',
          'To encrypt component props in the DOM',
          'To disable re-rendering of parent components',
        ],
        correctIndex: 1,
        points: 15,
        explanation:
          'Keys give elements a stable identity across renders so React can efficiently update, reorder, or preserve component state.',
      },
      {
        order: 3,
        text: 'In Tailwind CSS v4, how do you enable class-based dark mode using the `.dark` class in CSS?',
        options: [
          '@dark-mode class;',
          '@custom-variant dark (&:where(.dark, .dark *));',
          "theme: { darkMode: 'class' } inside HTML",
          "@variant dark { selector: '.dark'; }",
        ],
        correctIndex: 1,
        points: 15,
        explanation:
          'Tailwind v4 configures custom class-based dark mode directly in CSS with `@custom-variant dark (&:where(.dark, .dark *));`.',
      },
      {
        order: 4,
        text: 'What happens if you call a `useState` setter with the exact same value (per `Object.is`)?',
        options: [
          'React always reloads the entire page',
          'React throws a duplicate state error',
          'React bails out of re-rendering the component',
          'React resets all sibling hooks',
        ],
        correctIndex: 2,
        points: 15,
        explanation:
          'React compares the new state with the current state using `Object.is` and skips re-rendering when they are identical.',
      },
      {
        order: 5,
        text: 'Which Tailwind utility classes stack items vertically on mobile and lay them out in a row from the `md` breakpoint?',
        options: [
          'flex flex-col md:flex-row',
          'flex-row md:flex-col',
          'grid md:inline',
          'flex md:block',
        ],
        correctIndex: 0,
        points: 15,
        explanation:
          'Tailwind is mobile-first: `flex flex-col` sets vertical stacking by default, and `md:flex-row` switches to horizontal at `md` and up.',
      },
    ],
  },
  {
    title: 'SQL & PostgreSQL Deep Dive',
    description:
      'Challenge yourself with relational querying, joins, JSONB, transaction isolation, and conflict handling in PostgreSQL.',
    category: 'Databases',
    difficulty: Difficulty.Medium,
    shareCode: 'QZ-DB03',
    mode: QuizMode.EXAM,
    timeLimitSec: 300,
    shuffleQuestions: true,
    isPublished: true,
    questions: [
      {
        order: 1,
        text: 'Which SQL clause filters grouped aggregate results after `GROUP BY` has been applied?',
        options: ['WHERE', 'HAVING', 'DISTINCT', 'ORDER BY'],
        correctIndex: 1,
        points: 15,
        explanation:
          '`WHERE` filters individual rows before grouping, while `HAVING` filters grouped rows after aggregation.',
      },
      {
        order: 2,
        text: 'In PostgreSQL, which data type is best suited for indexing and querying structured JSON documents efficiently?',
        options: ['TEXT', 'JSON', 'JSONB', 'BYTEA'],
        correctIndex: 2,
        points: 15,
        explanation:
          '`JSONB` stores JSON in a decomposed binary format, supporting GIN indexing and faster query execution than plain `JSON`.',
      },
      {
        order: 3,
        text: 'What does a `LEFT JOIN` return when a row in the left table has no matching row in the right table?',
        options: [
          'The row is excluded from the result',
          'The row is included with NULLs for right-table columns',
          'PostgreSQL raises a foreign-key error',
          'A duplicate of the previous row is returned',
        ],
        correctIndex: 1,
        points: 15,
        explanation:
          'A `LEFT JOIN` preserves every row from the left table and fills unmatched right-table columns with `NULL`.',
      },
      {
        order: 4,
        text: 'What is the default transaction isolation level in PostgreSQL?',
        options: [
          'Read Uncommitted',
          'Read Committed',
          'Repeatable Read',
          'Serializable',
        ],
        correctIndex: 1,
        points: 15,
        explanation:
          'PostgreSQL defaults to `Read Committed`, meaning each statement sees a snapshot of data committed before that statement began.',
      },
      {
        order: 5,
        text: 'Which PostgreSQL clause ensures an insert updates an existing row when a unique constraint conflicts?',
        options: [
          'MERGE IGNORE',
          'INSERT REPLACE',
          'ON CONFLICT ... DO UPDATE',
          'ALTER ON DUPLICATE',
        ],
        correctIndex: 2,
        points: 15,
        explanation:
          'PostgreSQL implements upsert semantics with `INSERT ... ON CONFLICT (...) DO UPDATE SET ...`.',
      },
    ],
  },
  {
    title: 'DSA Quickfire Challenge',
    description:
      'High-speed exam covering time complexity, graph algorithms, trees, BFS/DFS, and amortized analysis.',
    category: 'DSA',
    difficulty: Difficulty.Hard,
    shareCode: 'QZ-DS04',
    mode: QuizMode.EXAM,
    timeLimitSec: 300,
    shuffleQuestions: true,
    isPublished: true,
    questions: [
      {
        order: 1,
        text: 'What is the worst-case time complexity of inserting an element into a balanced binary search tree (e.g., AVL or Red-Black Tree)?',
        options: ['O(1)', 'O(log n)', 'O(n)', 'O(n log n)'],
        correctIndex: 1,
        points: 20,
        explanation:
          'Self-balancing BSTs keep height bounded by `O(log n)`, guaranteeing logarithmic search, insert, and delete operations.',
      },
      {
        order: 2,
        text: 'Which algorithm finds the shortest path from a single source in a weighted graph with non-negative edge weights?',
        options: [
          "Kruskal's Algorithm",
          "Dijkstra's Algorithm",
          'Depth-First Search',
          'Floyd-Warshall Algorithm',
        ],
        correctIndex: 1,
        points: 20,
        explanation:
          "Dijkstra's algorithm greedily expands the closest unvisited node to compute single-source shortest paths when weights are non-negative.",
      },
      {
        order: 3,
        text: 'What is the space complexity of standard iterative Binary Search on a sorted array of size `n`?',
        options: ['O(1)', 'O(log n)', 'O(n)', 'O(n^2)'],
        correctIndex: 0,
        points: 20,
        explanation:
          'Iterative Binary Search only tracks a constant number of index pointers (`low`, `mid`, `high`), using `O(1)` auxiliary space.',
      },
      {
        order: 4,
        text: 'Which data structure is used to implement Breadth-First Search (BFS) traversal?',
        options: ['Stack', 'Queue', 'Min-Heap', 'Disjoint Set Union'],
        correctIndex: 1,
        points: 20,
        explanation:
          'BFS visits nodes level by level using a FIFO queue, ensuring nodes closer to the source are processed first.',
      },
      {
        order: 5,
        text: 'In amortized analysis, what is the time complexity of appending an element to a dynamically resized array (doubling capacity)?',
        options: [
          'O(1) amortized',
          'O(log n) amortized',
          'O(n) amortized',
          'O(n log n) amortized',
        ],
        correctIndex: 0,
        points: 20,
        explanation:
          'Although resizing costs `O(n)`, doubling ensures resizes happen exponentially less often, yielding `O(1)` amortized cost per append.',
      },
    ],
  },
  {
    title: 'Web Security & HTTP Basics',
    description:
      'Essential concepts for building safe web apps: HTTP semantics, status codes, SQL injection defense, cookies, and CORS.',
    category: 'Web Dev',
    difficulty: Difficulty.Medium,
    shareCode: 'QZ-WB05',
    mode: QuizMode.PRACTICE,
    timeLimitSec: 240,
    shuffleQuestions: false,
    isPublished: true,
    questions: [
      {
        order: 1,
        text: 'Which HTTP status code indicates that a request requires user authentication?',
        options: [
          '400 Bad Request',
          '401 Unauthorized',
          '403 Forbidden',
          '404 Not Found',
        ],
        correctIndex: 1,
        points: 15,
        explanation:
          '`401 Unauthorized` means authentication is missing or invalid; `403 Forbidden` means the user is known but lacks permission.',
      },
      {
        order: 2,
        text: 'What is the primary defense against SQL Injection attacks?',
        options: [
          'Base64-encoding SQL queries',
          'Using parameterized queries / prepared statements',
          'Hiding database errors from the console only',
          'Switching from GET to POST requests',
        ],
        correctIndex: 1,
        points: 15,
        explanation:
          'Parameterized queries separate SQL code from untrusted user input so input is never parsed as executable SQL.',
      },
      {
        order: 3,
        text: 'Which `Set-Cookie` attribute prevents client-side JavaScript from reading a session cookie via `document.cookie`?',
        options: ['Secure', 'SameSite=None', 'HttpOnly', 'Path=/'],
        correctIndex: 2,
        points: 15,
        explanation:
          '`HttpOnly` instructs the browser to exclude the cookie from `document.cookie`, helping mitigate token theft via XSS.',
      },
      {
        order: 4,
        text: 'Which HTTP method is defined as safe and idempotent for retrieving a resource without modifying server state?',
        options: ['POST', 'PATCH', 'GET', 'CONNECT'],
        correctIndex: 2,
        points: 15,
        explanation:
          '`GET` requests are both safe (read-only) and idempotent (repeating the request leaves server state unchanged).',
      },
      {
        order: 5,
        text: 'What does CORS (Cross-Origin Resource Sharing) primarily control in web browsers?',
        options: [
          'Database table encryption at rest',
          'Whether scripts on one origin can read responses from another origin',
          'How fast TLS certificates expire',
          'Server CPU throttling limits',
        ],
        correctIndex: 1,
        points: 15,
        explanation:
          'CORS uses HTTP headers to tell browsers which cross-origin requests are permitted to expose responses to frontend code.',
      },
    ],
  },
  {
    title: 'Tech & General Knowledge',
    description:
      'A quick, approachable warm-up quiz on everyday developer terminology, networking, and computing fundamentals.',
    category: 'General',
    difficulty: Difficulty.Easy,
    shareCode: 'QZ-GK06',
    mode: QuizMode.PRACTICE,
    timeLimitSec: 180,
    shuffleQuestions: false,
    isPublished: true,
    questions: [
      {
        order: 1,
        text: 'What does the acronym "API" stand for in software engineering?',
        options: [
          'Automated Process Integrator',
          'Application Programming Interface',
          'Applied Protocol Index',
          'Asynchronous Packet Input',
        ],
        correctIndex: 1,
        points: 10,
        explanation:
          'API stands for Application Programming Interface, defining a contract for how software components communicate.',
      },
      {
        order: 2,
        text: 'Which version control system was created by Linus Torvalds in 2005?',
        options: ['Subversion (SVN)', 'Mercurial', 'Git', 'Perforce'],
        correctIndex: 2,
        points: 10,
        explanation:
          'Linus Torvalds created Git in 2005 to manage Linux kernel development efficiently as a distributed VCS.',
      },
      {
        order: 3,
        text: 'Which protocol translates human-readable domain names (like `example.com`) into IP addresses?',
        options: ['FTP', 'DNS', 'SSH', 'SMTP'],
        correctIndex: 1,
        points: 10,
        explanation:
          'The Domain Name System (DNS) resolves domain names to IP addresses so devices can locate servers on the internet.',
      },
      {
        order: 4,
        text: 'What does JSON stand for?',
        options: [
          'JavaScript Object Notation',
          'Java Standard Output Network',
          'Joined Serialized Object Name',
          'JSON Secure Origin Node',
        ],
        correctIndex: 0,
        points: 10,
        explanation:
          'JSON stands for JavaScript Object Notation, a lightweight text format for exchanging structured data.',
      },
      {
        order: 5,
        text: 'How many bits are in a standard byte?',
        options: ['4', '8', '16', '32'],
        correctIndex: 1,
        points: 10,
        explanation:
          'A standard byte consists of 8 bits, capable of representing 256 distinct values (0 to 255).',
      },
    ],
  },
];

const SEED_ATTEMPTS = [
  {
    id: '00000000-0000-4000-8000-00000000a001',
    shareCode: 'QZ-JS01',
    userEmail: 'alex@quizmaker.com',
    guestName: null,
    selectedIndices: [1, 2, 1, 1, 2],
    timeTakenSec: 64,
    startedMinutesAgo: 180,
  },
  {
    id: '00000000-0000-4000-8000-00000000a002',
    shareCode: 'QZ-RX02',
    userEmail: 'alex@quizmaker.com',
    guestName: null,
    selectedIndices: [2, 1, 1, 0, 0],
    timeTakenSec: 112,
    startedMinutesAgo: 120,
  },
  {
    id: '00000000-0000-4000-8000-00000000a003',
    shareCode: 'QZ-JS01',
    userEmail: null,
    guestName: 'Jordan Lee',
    selectedIndices: [1, 2, 0, 1, 2],
    timeTakenSec: 88,
    startedMinutesAgo: 60,
  },
];

function computeAttemptStats(questions, selectedIndices) {
  let score = 0;
  let totalPoints = 0;
  let correctCount = 0;
  let currentStreak = 0;
  let maxStreak = 0;
  const answers = [];

  for (let i = 0; i < questions.length; i += 1) {
    const q = questions[i];
    const selectedIndex = selectedIndices[i] ?? null;
    const isCorrect = selectedIndex === q.correctIndex;
    totalPoints += q.points;

    if (isCorrect) {
      score += q.points;
      correctCount += 1;
      currentStreak += 1;
      if (currentStreak > maxStreak) maxStreak = currentStreak;
    } else {
      currentStreak = 0;
    }

    answers.push({
      questionId: q.id,
      order: q.order,
      selectedIndex,
      correctIndex: q.correctIndex,
      isCorrect,
      pointsEarned: isCorrect ? q.points : 0,
    });
  }

  const percentage =
    totalPoints > 0 ? Math.round((score / totalPoints) * 10000) / 100 : 0;

  return { answers, score, totalPoints, percentage, correctCount, maxStreak };
}

async function resetDatabase() {
  console.log('[Seed] --reset flag detected. Clearing tables in dependency order...');
  await prisma.attempt.deleteMany();
  await prisma.question.deleteMany();
  await prisma.quiz.deleteMany();
  await prisma.user.deleteMany();
  console.log('[Seed] Existing records cleared.');
}

async function main() {
  if (shouldReset) {
    await resetDatabase();
  }

  // 1. Seed users idempotently
  const usersByEmail = new Map();
  for (const userData of DEMO_USERS) {
    const passwordHash = await bcrypt.hash(userData.passwordPlain, 10);
    const user = await prisma.user.upsert({
      where: { email: userData.email },
      update: {
        name: userData.name,
        passwordHash,
      },
      create: {
        name: userData.name,
        email: userData.email,
        passwordHash,
      },
    });
    usersByEmail.set(user.email, user);
  }

  const creator = usersByEmail.get('demo@quizmaker.com');

  // 2. Seed quizzes and questions idempotently
  const quizByShareCode = new Map();
  const questionsByShareCode = new Map();

  for (const quizData of QUIZZES_DATA) {
    const quiz = await prisma.quiz.upsert({
      where: { shareCode: quizData.shareCode },
      update: {
        title: quizData.title,
        description: quizData.description,
        category: quizData.category,
        difficulty: quizData.difficulty,
        mode: quizData.mode,
        timeLimitSec: quizData.timeLimitSec,
        shuffleQuestions: quizData.shuffleQuestions,
        isPublished: quizData.isPublished,
        creatorId: creator.id,
      },
      create: {
        title: quizData.title,
        description: quizData.description,
        category: quizData.category,
        difficulty: quizData.difficulty,
        shareCode: quizData.shareCode,
        mode: quizData.mode,
        timeLimitSec: quizData.timeLimitSec,
        shuffleQuestions: quizData.shuffleQuestions,
        isPublished: quizData.isPublished,
        creatorId: creator.id,
      },
    });

    quizByShareCode.set(quiz.shareCode, quiz);

    const existingQuestions = await prisma.question.findMany({
      where: { quizId: quiz.id },
    });
    const existingByOrder = new Map(existingQuestions.map((q) => [q.order, q]));
    const seededQuestions = [];

    for (const qData of quizData.questions) {
      const existing = existingByOrder.get(qData.order);
      if (existing) {
        const updated = await prisma.question.update({
          where: { id: existing.id },
          data: {
            text: qData.text,
            options: qData.options,
            correctIndex: qData.correctIndex,
            points: qData.points,
            explanation: qData.explanation,
          },
        });
        seededQuestions.push(updated);
      } else {
        const created = await prisma.question.create({
          data: {
            quizId: quiz.id,
            order: qData.order,
            text: qData.text,
            options: qData.options,
            correctIndex: qData.correctIndex,
            points: qData.points,
            explanation: qData.explanation,
          },
        });
        seededQuestions.push(created);
      }
    }

    // Keep questions sorted by order
    seededQuestions.sort((a, b) => a.order - b.order);
    questionsByShareCode.set(quiz.shareCode, seededQuestions);
  }

  // 3. Seed deterministic sample completed attempts idempotently
  const nowMs = Date.now();
  for (const attemptSeed of SEED_ATTEMPTS) {
    const quiz = quizByShareCode.get(attemptSeed.shareCode);
    const questions = questionsByShareCode.get(attemptSeed.shareCode);
    if (!quiz || !questions) continue;

    const user = attemptSeed.userEmail
      ? usersByEmail.get(attemptSeed.userEmail)
      : null;
    const stats = computeAttemptStats(questions, attemptSeed.selectedIndices);
    const startedAt = new Date(nowMs - attemptSeed.startedMinutesAgo * 60 * 1000);
    const completedAt = new Date(
      startedAt.getTime() + attemptSeed.timeTakenSec * 1000
    );

    await prisma.attempt.upsert({
      where: { id: attemptSeed.id },
      update: {
        quizId: quiz.id,
        userId: user ? user.id : null,
        guestName: attemptSeed.guestName,
        answers: stats.answers,
        score: stats.score,
        totalPoints: stats.totalPoints,
        percentage: stats.percentage,
        correctCount: stats.correctCount,
        maxStreak: stats.maxStreak,
        timeTakenSec: attemptSeed.timeTakenSec,
      },
      create: {
        id: attemptSeed.id,
        quizId: quiz.id,
        userId: user ? user.id : null,
        guestName: attemptSeed.guestName,
        answers: stats.answers,
        score: stats.score,
        totalPoints: stats.totalPoints,
        percentage: stats.percentage,
        correctCount: stats.correctCount,
        maxStreak: stats.maxStreak,
        timeTakenSec: attemptSeed.timeTakenSec,
        startedAt,
        completedAt,
      },
    });
  }

  const [usersCount, quizzesCount, questionsCount, attemptsCount] =
    await Promise.all([
      prisma.user.count(),
      prisma.quiz.count(),
      prisma.question.count(),
      prisma.attempt.count(),
    ]);

  console.log('[Seed] Completed successfully.');
  console.log(
    `[Seed] Counts -> users: ${usersCount}, quizzes: ${quizzesCount}, questions: ${questionsCount}, attempts: ${attemptsCount}`
  );
}

main()
  .catch((error) => {
    console.error('[Seed] Failed:', error);
    process.exitCode = 1;
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
