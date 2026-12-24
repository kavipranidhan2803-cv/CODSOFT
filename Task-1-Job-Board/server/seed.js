import 'dotenv/config';
import bcrypt from 'bcryptjs';
import { ExperienceLevel, JobType, UserRole, WorkMode } from '@prisma/client';
import { disconnectDB, prisma } from './src/config/db.js';

const shouldReset = process.argv.includes('--reset');
const DEMO_PASSWORD = process.env.DEMO_SEED_PASSWORD || 'Demo@123';

const DEMO_JOBS = [
  {
    title: 'Senior Full-Stack Engineer',
    company: 'Northstar Labs',
    location: 'San Francisco, CA',
    workMode: WorkMode.Remote,
    jobType: JobType.FullTime,
    experienceLevel: ExperienceLevel.Senior,
    salaryRange: '$155,000 - $185,000',
    description:
      'Own core product workflows end-to-end across our React frontend and Node.js API platform. You will collaborate directly with design and product leads to ship high-impact features with strong observability and performance.',
    requirements: [
      '5+ years of experience with React, Node.js, and modern JavaScript/TypeScript',
      'Strong understanding of REST API design and PostgreSQL data modeling',
      'Experience scaling cloud-deployed web applications and CI/CD pipelines',
      'Clear written communication and mentorship habits for distributed teams',
    ],
  },
  {
    title: 'Frontend Developer (React)',
    company: 'Northstar Labs',
    location: 'Austin, TX',
    workMode: WorkMode.Hybrid,
    jobType: JobType.FullTime,
    experienceLevel: ExperienceLevel.MidLevel,
    salaryRange: '$105,000 - $130,000',
    description:
      'Build accessible, responsive interfaces with React, Tailwind CSS, and Framer Motion. You will help maintain our design system and turn Figma explorations into crisp, fast production UI.',
    requirements: [
      '2-4 years building production SPAs with React and Vite or Next.js',
      'Proficiency with Tailwind CSS, responsive layouts, and WCAG accessibility basics',
      'Comfort consuming REST APIs and managing asynchronous UI states',
      'Eye for spacing, micro-interactions, and clean component architecture',
    ],
  },
  {
    title: 'Backend Platform Engineer',
    company: 'Northstar Labs',
    location: 'New York, NY',
    workMode: WorkMode.OnSite,
    jobType: JobType.FullTime,
    experienceLevel: ExperienceLevel.Lead,
    salaryRange: '$175,000 - $210,000',
    description:
      'Architect resilient backend services, indexing strategies, and multi-tenant authorization boundaries powering thousands of daily employer and candidate workflows.',
    requirements: [
      '7+ years designing distributed backend systems in Node.js, Go, or Python',
      'Deep expertise in PostgreSQL query tuning, caching, and API security hardening',
      'Track record leading technical RFCs and mentoring senior engineers',
      'Hands-on experience with containerization and structured logging/monitoring',
    ],
  },
  {
    title: 'Software Engineering Intern',
    company: 'Northstar Labs',
    location: 'Seattle, WA',
    workMode: WorkMode.Hybrid,
    jobType: JobType.Internship,
    experienceLevel: ExperienceLevel.EntryLevel,
    salaryRange: '$32 - $40 / hr',
    description:
      'Join our product engineering team for a 12-week paid internship. You will ship customer-facing features alongside a dedicated mentor, participate in code reviews, and present your work to leadership.',
    requirements: [
      'Currently pursuing a degree in Computer Science or equivalent practical experience',
      'Familiarity with JavaScript/TypeScript, Git, and web fundamentals (HTML/CSS/HTTP)',
      'Curiosity to learn full-stack development across React and Express',
      'Strong problem-solving mindset and eagerness for feedback',
    ],
  },
  {
    title: 'DevOps & Cloud Engineer',
    company: 'Northstar Labs',
    location: 'Remote (US / EU)',
    workMode: WorkMode.Remote,
    jobType: JobType.Contract,
    experienceLevel: ExperienceLevel.MidLevel,
    salaryRange: '$75 - $95 / hr',
    description:
      'Partner with our engineering team on a 6-month contract to automate preview environments, improve deployment speed, and strengthen uptime monitoring across staging and production.',
    requirements: [
      '3+ years managing AWS or GCP infrastructure using Terraform or similar IaC',
      'Experience with Docker, GitHub Actions, and zero-downtime deployment workflows',
      'Solid understanding of TLS, secret management, and least-privilege IAM policies',
      'Ability to document operational runbooks clearly for product engineers',
    ],
  },
  {
    title: 'QA Automation Engineer',
    company: 'Northstar Labs',
    location: 'Chicago, IL',
    workMode: WorkMode.OnSite,
    jobType: JobType.FullTime,
    experienceLevel: ExperienceLevel.EntryLevel,
    salaryRange: '$72,000 - $88,000',
    description:
      'Help raise our quality bar by building reliable end-to-end and API test suites. You will work inside agile squads to catch regressions early and keep releases predictable.',
    requirements: [
      '0-2 years of experience with automated testing using Playwright, Cypress, or Jest',
      'Understanding of REST API testing, status codes, and edge-case analysis',
      'Detail-oriented bug reporting with reproducible steps',
      'Comfort collaborating directly with developers and product managers',
    ],
  },
];

async function seed() {
  if (shouldReset) {
    console.log('[seed] --reset flag detected. Clearing existing tables...');
    await prisma.$transaction([
      prisma.application.deleteMany(),
      prisma.job.deleteMany(),
      prisma.user.deleteMany(),
    ]);
  }

  const passwordHash = await bcrypt.hash(DEMO_PASSWORD, 10);

  // 1. Seed Demo Employer (idempotent upsert by unique email)
  const employer = await prisma.user.upsert({
    where: { email: 'employer@demo.com' },
    update: {
      name: 'Maya Patel',
      passwordHash,
      role: UserRole.EMPLOYER,
      companyName: 'Northstar Labs',
      bio: 'Talent Lead at Northstar Labs — building modern hiring and productivity tools for distributed engineering teams.',
      resumeUrl: '',
    },
    create: {
      name: 'Maya Patel',
      email: 'employer@demo.com',
      passwordHash,
      role: UserRole.EMPLOYER,
      companyName: 'Northstar Labs',
      bio: 'Talent Lead at Northstar Labs — building modern hiring and productivity tools for distributed engineering teams.',
      resumeUrl: '',
    },
  });

  // 2. Seed 6 Realistic Tech Job Listings (idempotent upsert by title + employerId)
  const seededJobs = [];
  for (const jobData of DEMO_JOBS) {
    const existing = await prisma.job.findFirst({
      where: {
        title: jobData.title,
        employerId: employer.id,
      },
      select: { id: true },
    });

    const job = existing
      ? await prisma.job.update({
          where: { id: existing.id },
          data: { ...jobData, employerId: employer.id },
        })
      : await prisma.job.create({
          data: { ...jobData, employerId: employer.id },
        });

    seededJobs.push(job);
  }

  // 3. Seed Demo Candidate (idempotent upsert by unique email, saves first 2 jobs)
  const savedJobConnect = seededJobs.slice(0, 2).map((job) => ({ id: job.id }));
  const candidate = await prisma.user.upsert({
    where: { email: 'candidate@demo.com' },
    update: {
      name: 'Alex Rivera',
      passwordHash,
      role: UserRole.CANDIDATE,
      companyName: '',
      bio: 'Full-stack developer passionate about React, Node.js, and crafting fast, accessible web products.',
      resumeUrl: 'https://example.com/resumes/alex-rivera-resume.pdf',
      savedJobs: {
        connect: savedJobConnect,
      },
    },
    create: {
      name: 'Alex Rivera',
      email: 'candidate@demo.com',
      passwordHash,
      role: UserRole.CANDIDATE,
      companyName: '',
      bio: 'Full-stack developer passionate about React, Node.js, and crafting fast, accessible web products.',
      resumeUrl: 'https://example.com/resumes/alex-rivera-resume.pdf',
      savedJobs: {
        connect: savedJobConnect,
      },
    },
    include: {
      savedJobs: { select: { id: true } },
    },
  });

  console.log('\n[seed] Database seeded successfully:');
  console.log(`  Employer : ${employer.email} / ${DEMO_PASSWORD} (id: ${employer.id})`);
  console.log(
    `  Candidate: ${candidate.email} / ${DEMO_PASSWORD} (id: ${candidate.id}, savedJobs: ${candidate.savedJobs.length})`
  );
  console.log(`  Jobs     : ${seededJobs.length} tech listings upserted`);
}

seed()
  .catch((err) => {
    console.error('\n[seed] Failed to seed database:', err.message);
    process.exitCode = 1;
  })
  .finally(async () => {
    await disconnectDB();
  });
