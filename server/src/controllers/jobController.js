import { UserRole } from '@prisma/client';
import { prisma } from '../config/db.js';
import {
  EXPERIENCE_LEVEL_LABELS,
  JOB_TYPE_LABELS,
  WORK_MODE_LABELS,
  parseExperienceLevel,
  parseJobType,
  parseWorkMode,
  serializeJob,
} from '../utils/jobEnums.js';

const JOB_PUBLIC_INCLUDE = {
  employer: {
    select: {
      id: true,
      name: true,
      companyName: true,
      bio: true,
    },
  },
  _count: {
    select: {
      applications: true,
    },
  },
};

export async function listJobs(req, res, next) {
  try {
    const { search, location, workMode, jobType, experienceLevel, featured } = req.query;
    const where = {};

    const cleanSearch = typeof search === 'string' ? search.trim() : '';
    if (cleanSearch) {
      where.OR = [
        { title: { contains: cleanSearch, mode: 'insensitive' } },
        { company: { contains: cleanSearch, mode: 'insensitive' } },
        { description: { contains: cleanSearch, mode: 'insensitive' } },
      ];
    }

    const cleanLocation = typeof location === 'string' ? location.trim() : '';
    if (cleanLocation) {
      where.location = { contains: cleanLocation, mode: 'insensitive' };
    }

    const parsedWorkMode = parseWorkMode(workMode);
    if (!parsedWorkMode.empty) {
      if (!parsedWorkMode.value) {
        return res.status(400).json({
          error: 'ValidationError',
          message: `Invalid workMode. Allowed values: ${Object.values(WORK_MODE_LABELS).join(', ')}.`,
        });
      }
      where.workMode = parsedWorkMode.value;
    }

    const parsedJobType = parseJobType(jobType);
    if (!parsedJobType.empty) {
      if (!parsedJobType.value) {
        return res.status(400).json({
          error: 'ValidationError',
          message: `Invalid jobType. Allowed values: ${Object.values(JOB_TYPE_LABELS).join(', ')}.`,
        });
      }
      where.jobType = parsedJobType.value;
    }

    const parsedExperience = parseExperienceLevel(experienceLevel);
    if (!parsedExperience.empty) {
      if (!parsedExperience.value) {
        return res.status(400).json({
          error: 'ValidationError',
          message: `Invalid experienceLevel. Allowed values: ${Object.values(EXPERIENCE_LEVEL_LABELS).join(', ')}.`,
        });
      }
      where.experienceLevel = parsedExperience.value;
    }

    const isFeatured = featured === 'true' || featured === '1';

    const jobs = await prisma.job.findMany({
      where,
      include: JOB_PUBLIC_INCLUDE,
      orderBy: { createdAt: 'desc' },
      ...(isFeatured ? { take: 6 } : {}),
    });

    let savedIds = new Set();
    if (req.user?.role === UserRole.CANDIDATE && jobs.length > 0) {
      const candidate = await prisma.user.findUnique({
        where: { id: req.user.id },
        select: { savedJobs: { select: { id: true } } },
      });
      savedIds = new Set((candidate?.savedJobs || []).map((j) => j.id));
    }

    const serialized = jobs.map((job) =>
      serializeJob(
        job,
        req.user?.role === UserRole.CANDIDATE ? { isSaved: savedIds.has(job.id) } : {}
      )
    );

    return res.status(200).json({
      jobs: serialized,
      total: serialized.length,
    });
  } catch (err) {
    return next(err);
  }
}

export async function getJobById(req, res, next) {
  try {
    const { id } = req.params;
    if (!id || typeof id !== 'string' || !id.trim()) {
      return res.status(404).json({
        error: 'Not Found',
        message: 'Job listing not found.',
      });
    }

    const job = await prisma.job.findUnique({
      where: { id: id.trim() },
      include: JOB_PUBLIC_INCLUDE,
    });

    if (!job) {
      return res.status(404).json({
        error: 'Not Found',
        message: 'Job listing not found.',
      });
    }

    let extras = {};
    if (req.user) {
      if (req.user.role === UserRole.CANDIDATE) {
        const [savedMatch, applicationMatch] = await Promise.all([
          prisma.user.findFirst({
            where: {
              id: req.user.id,
              savedJobs: { some: { id: job.id } },
            },
            select: { id: true },
          }),
          prisma.application.findUnique({
            where: {
              jobId_candidateId: {
                jobId: job.id,
                candidateId: req.user.id,
              },
            },
            select: { id: true, status: true },
          }),
        ]);

        extras = {
          isSaved: Boolean(savedMatch),
          hasApplied: Boolean(applicationMatch),
        };
      } else {
        extras = {
          isSaved: false,
          hasApplied: false,
        };
      }
    }

    return res.status(200).json({
      job: serializeJob(job, extras),
    });
  } catch (err) {
    if (err.code === 'P2023') {
      return res.status(404).json({
        error: 'Not Found',
        message: 'Job listing not found.',
      });
    }
    return next(err);
  }
}

export async function toggleSaveJob(req, res, next) {
  try {
    const { id } = req.params;
    const job = await prisma.job.findUnique({
      where: { id: id.trim() },
      select: { id: true },
    });

    if (!job) {
      return res.status(404).json({
        error: 'Not Found',
        message: 'Job listing not found.',
      });
    }

    const alreadySaved = await prisma.user.findFirst({
      where: {
        id: req.user.id,
        savedJobs: { some: { id: job.id } },
      },
      select: { id: true },
    });

    if (alreadySaved) {
      await prisma.user.update({
        where: { id: req.user.id },
        data: {
          savedJobs: { disconnect: { id: job.id } },
        },
      });
      return res.status(200).json({ saved: false, jobId: job.id });
    }

    await prisma.user.update({
      where: { id: req.user.id },
      data: {
        savedJobs: { connect: { id: job.id } },
      },
    });
    return res.status(200).json({ saved: true, jobId: job.id });
  } catch (err) {
    if (err.code === 'P2023') {
      return res.status(404).json({
        error: 'Not Found',
        message: 'Job listing not found.',
      });
    }
    return next(err);
  }
}
