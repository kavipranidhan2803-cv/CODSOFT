import { UserRole } from '@prisma/client';
import { prisma } from '../config/db.js';
import {
  EXPERIENCE_LEVEL_LABELS,
  JOB_TYPE_LABELS,
  WORK_MODE_LABELS,
  parseExperienceLevel,
  parseJobType,
  parseRequirements,
  parseWorkMode,
  serializeJob,
} from '../utils/jobEnums.js';

export const JOB_PUBLIC_INCLUDE = {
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

export async function createJob(req, res, next) {
  try {
    const {
      title,
      company,
      location,
      workMode,
      jobType,
      experienceLevel,
      salaryRange,
      description,
      requirements,
    } = req.body ?? {};

    const cleanTitle = typeof title === 'string' ? title.trim() : '';
    const cleanCompany =
      typeof company === 'string' && company.trim()
        ? company.trim()
        : (req.user.companyName || '').trim();
    const cleanLocation = typeof location === 'string' ? location.trim() : '';
    const cleanSalary = typeof salaryRange === 'string' ? salaryRange.trim() : '';
    const cleanDescription = typeof description === 'string' ? description.trim() : '';

    if (!cleanTitle) {
      return res.status(400).json({ error: 'ValidationError', message: 'Job title is required.' });
    }
    if (!cleanCompany) {
      return res.status(400).json({
        error: 'ValidationError',
        message: 'Company name is required (or set it in your Employer profile).',
      });
    }
    if (!cleanLocation) {
      return res.status(400).json({ error: 'ValidationError', message: 'Location is required.' });
    }
    if (!cleanSalary) {
      return res.status(400).json({ error: 'ValidationError', message: 'Salary range is required.' });
    }
    if (!cleanDescription) {
      return res.status(400).json({ error: 'ValidationError', message: 'Description is required.' });
    }

    const parsedWorkMode = parseWorkMode(workMode);
    if (parsedWorkMode.empty || !parsedWorkMode.value) {
      return res.status(400).json({
        error: 'ValidationError',
        message: `workMode is required. Allowed values: ${Object.values(WORK_MODE_LABELS).join(', ')}.`,
      });
    }

    const parsedJobType = parseJobType(jobType);
    if (parsedJobType.empty || !parsedJobType.value) {
      return res.status(400).json({
        error: 'ValidationError',
        message: `jobType is required. Allowed values: ${Object.values(JOB_TYPE_LABELS).join(', ')}.`,
      });
    }

    const parsedExperience = parseExperienceLevel(experienceLevel);
    if (parsedExperience.empty || !parsedExperience.value) {
      return res.status(400).json({
        error: 'ValidationError',
        message: `experienceLevel is required. Allowed values: ${Object.values(EXPERIENCE_LEVEL_LABELS).join(', ')}.`,
      });
    }

    const cleanedRequirements = parseRequirements(requirements);

    const job = await prisma.job.create({
      data: {
        title: cleanTitle,
        company: cleanCompany,
        location: cleanLocation,
        workMode: parsedWorkMode.value,
        jobType: parsedJobType.value,
        experienceLevel: parsedExperience.value,
        salaryRange: cleanSalary,
        description: cleanDescription,
        requirements: cleanedRequirements,
        employerId: req.user.id,
      },
      include: JOB_PUBLIC_INCLUDE,
    });

    return res.status(201).json({
      job: serializeJob(job),
    });
  } catch (err) {
    return next(err);
  }
}

export async function updateJob(req, res, next) {
  try {
    const { id } = req.params;
    const existing = await prisma.job.findUnique({
      where: { id: id.trim() },
      select: { id: true, employerId: true },
    });

    if (!existing) {
      return res.status(404).json({
        error: 'Not Found',
        message: 'Job listing not found.',
      });
    }

    if (existing.employerId !== req.user.id) {
      return res.status(403).json({
        error: 'Forbidden',
        message: 'You can only edit job listings that you posted.',
      });
    }

    const {
      title,
      company,
      location,
      workMode,
      jobType,
      experienceLevel,
      salaryRange,
      description,
      requirements,
    } = req.body ?? {};

    const data = {};

    if (title !== undefined) {
      const clean = typeof title === 'string' ? title.trim() : '';
      if (!clean) {
        return res.status(400).json({ error: 'ValidationError', message: 'Job title cannot be empty.' });
      }
      data.title = clean;
    }

    if (company !== undefined) {
      const clean = typeof company === 'string' ? company.trim() : '';
      if (!clean) {
        return res.status(400).json({ error: 'ValidationError', message: 'Company name cannot be empty.' });
      }
      data.company = clean;
    }

    if (location !== undefined) {
      const clean = typeof location === 'string' ? location.trim() : '';
      if (!clean) {
        return res.status(400).json({ error: 'ValidationError', message: 'Location cannot be empty.' });
      }
      data.location = clean;
    }

    if (salaryRange !== undefined) {
      const clean = typeof salaryRange === 'string' ? salaryRange.trim() : '';
      if (!clean) {
        return res.status(400).json({ error: 'ValidationError', message: 'Salary range cannot be empty.' });
      }
      data.salaryRange = clean;
    }

    if (description !== undefined) {
      const clean = typeof description === 'string' ? description.trim() : '';
      if (!clean) {
        return res.status(400).json({ error: 'ValidationError', message: 'Description cannot be empty.' });
      }
      data.description = clean;
    }

    if (workMode !== undefined) {
      const parsed = parseWorkMode(workMode);
      if (parsed.empty || !parsed.value) {
        return res.status(400).json({
          error: 'ValidationError',
          message: `Invalid workMode. Allowed values: ${Object.values(WORK_MODE_LABELS).join(', ')}.`,
        });
      }
      data.workMode = parsed.value;
    }

    if (jobType !== undefined) {
      const parsed = parseJobType(jobType);
      if (parsed.empty || !parsed.value) {
        return res.status(400).json({
          error: 'ValidationError',
          message: `Invalid jobType. Allowed values: ${Object.values(JOB_TYPE_LABELS).join(', ')}.`,
        });
      }
      data.jobType = parsed.value;
    }

    if (experienceLevel !== undefined) {
      const parsed = parseExperienceLevel(experienceLevel);
      if (parsed.empty || !parsed.value) {
        return res.status(400).json({
          error: 'ValidationError',
          message: `Invalid experienceLevel. Allowed values: ${Object.values(EXPERIENCE_LEVEL_LABELS).join(', ')}.`,
        });
      }
      data.experienceLevel = parsed.value;
    }

    if (requirements !== undefined) {
      data.requirements = parseRequirements(requirements);
    }

    const updated = await prisma.job.update({
      where: { id: existing.id },
      data,
      include: JOB_PUBLIC_INCLUDE,
    });

    return res.status(200).json({
      job: serializeJob(updated),
    });
  } catch (err) {
    if (err.code === 'P2023') {
      return res.status(404).json({ error: 'Not Found', message: 'Job listing not found.' });
    }
    return next(err);
  }
}

export async function deleteJob(req, res, next) {
  try {
    const { id } = req.params;
    const existing = await prisma.job.findUnique({
      where: { id: id.trim() },
      select: { id: true, employerId: true },
    });

    if (!existing) {
      return res.status(404).json({
        error: 'Not Found',
        message: 'Job listing not found.',
      });
    }

    if (existing.employerId !== req.user.id) {
      return res.status(403).json({
        error: 'Forbidden',
        message: 'You can only delete job listings that you posted.',
      });
    }

    await prisma.job.delete({
      where: { id: existing.id },
    });

    return res.status(200).json({
      deleted: true,
      id: existing.id,
    });
  } catch (err) {
    if (err.code === 'P2023') {
      return res.status(404).json({ error: 'Not Found', message: 'Job listing not found.' });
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
