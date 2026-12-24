import { ExperienceLevel, JobType, WorkMode } from '@prisma/client';

export const WORK_MODE_LABELS = {
  [WorkMode.Remote]: 'Remote',
  [WorkMode.Hybrid]: 'Hybrid',
  [WorkMode.OnSite]: 'On-site',
};

export const JOB_TYPE_LABELS = {
  [JobType.FullTime]: 'Full-time',
  [JobType.Internship]: 'Internship',
  [JobType.Contract]: 'Contract',
};

export const EXPERIENCE_LEVEL_LABELS = {
  [ExperienceLevel.EntryLevel]: 'Entry-level',
  [ExperienceLevel.MidLevel]: 'Mid-level',
  [ExperienceLevel.Senior]: 'Senior',
  [ExperienceLevel.Lead]: 'Lead',
};

function buildLookup(labelMap) {
  const lookup = new Map();
  for (const [enumKey, label] of Object.entries(labelMap)) {
    lookup.set(enumKey.toLowerCase(), enumKey);
    lookup.set(label.toLowerCase(), enumKey);
    lookup.set(label.toLowerCase().replace(/[^a-z0-9]/g, ''), enumKey);
  }
  return lookup;
}

const WORK_MODE_LOOKUP = buildLookup(WORK_MODE_LABELS);
const JOB_TYPE_LOOKUP = buildLookup(JOB_TYPE_LABELS);
const EXPERIENCE_LEVEL_LOOKUP = buildLookup(EXPERIENCE_LEVEL_LABELS);

function parseEnumParam(value, lookup) {
  if (typeof value !== 'string') return { empty: true, value: null };
  const trimmed = value.trim();
  if (!trimmed) return { empty: true, value: null };

  const matched =
    lookup.get(trimmed.toLowerCase()) ||
    lookup.get(trimmed.toLowerCase().replace(/[^a-z0-9]/g, ''));

  return { empty: false, value: matched || null };
}

export const parseWorkMode = (value) => parseEnumParam(value, WORK_MODE_LOOKUP);
export const parseJobType = (value) => parseEnumParam(value, JOB_TYPE_LOOKUP);
export const parseExperienceLevel = (value) => parseEnumParam(value, EXPERIENCE_LEVEL_LOOKUP);

export function serializeJob(job, extras = {}) {
  const applicantCount = job._count?.applications ?? 0;

  return {
    id: job.id,
    title: job.title,
    company: job.company,
    location: job.location,
    workMode: WORK_MODE_LABELS[job.workMode] || job.workMode,
    jobType: JOB_TYPE_LABELS[job.jobType] || job.jobType,
    experienceLevel: EXPERIENCE_LEVEL_LABELS[job.experienceLevel] || job.experienceLevel,
    salaryRange: job.salaryRange,
    description: job.description,
    requirements: job.requirements,
    employerId: job.employerId,
    employer: job.employer
      ? {
          id: job.employer.id,
          name: job.employer.name,
          companyName: job.employer.companyName,
          bio: job.employer.bio,
        }
      : undefined,
    applicantCount,
    _count: {
      applications: applicantCount,
    },
    createdAt: job.createdAt,
    updatedAt: job.updatedAt,
    ...extras,
  };
}
