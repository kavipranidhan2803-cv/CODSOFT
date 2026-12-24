import { ApplicationStatus } from '@prisma/client';
import { prisma } from '../config/db.js';
import {
  APPLICATION_STATUS_LABELS,
  JOB_TYPE_LABELS,
  WORK_MODE_LABELS,
  parseApplicationStatus,
  serializeJob,
} from '../utils/jobEnums.js';
import { JOB_PUBLIC_INCLUDE } from './jobController.js';
import { sendApplicationStatusEmail } from '../utils/mailer.js';

const APPLICATION_EMPLOYER_INCLUDE = {
  candidate: {
    select: {
      id: true,
      name: true,
      email: true,
      bio: true,
      resumeUrl: true,
    },
  },
  job: {
    select: {
      id: true,
      title: true,
      company: true,
      location: true,
      workMode: true,
      jobType: true,
      employerId: true,
    },
  },
};

async function computeEmployerStats(employerId) {
  const [totalJobs, grouped] = await Promise.all([
    prisma.job.count({ where: { employerId } }),
    prisma.application.groupBy({
      by: ['status'],
      where: { job: { employerId } },
      _count: { _all: true },
    }),
  ]);

  let totalApplicants = 0;
  let shortlistedCount = 0;
  let interviewCount = 0;

  for (const row of grouped) {
    totalApplicants += row._count._all;
    if (row.status === ApplicationStatus.Shortlisted) shortlistedCount = row._count._all;
    if (row.status === ApplicationStatus.Interview) interviewCount = row._count._all;
  }

  return {
    totalJobs,
    totalApplicants,
    shortlistedCount,
    interviewCount,
  };
}

function serializeApplication(app) {
  return {
    id: app.id,
    jobId: app.jobId,
    candidateId: app.candidateId,
    resumeUrl: app.resumeUrl || app.candidate?.resumeUrl || '',
    coverNote: app.coverNote || '',
    status: APPLICATION_STATUS_LABELS[app.status] || app.status,
    createdAt: app.createdAt,
    updatedAt: app.updatedAt,
    candidate: app.candidate
      ? {
          id: app.candidate.id,
          name: app.candidate.name,
          email: app.candidate.email,
          bio: app.candidate.bio,
          resumeUrl: app.candidate.resumeUrl,
        }
      : undefined,
    job: app.job
      ? {
          id: app.job.id,
          title: app.job.title,
          company: app.job.company,
          location: app.job.location,
          workMode: WORK_MODE_LABELS[app.job.workMode] || app.job.workMode,
          jobType: JOB_TYPE_LABELS[app.job.jobType] || app.job.jobType,
        }
      : undefined,
  };
}

export async function getEmployerJobs(req, res, next) {
  try {
    const [jobs, stats] = await Promise.all([
      prisma.job.findMany({
        where: { employerId: req.user.id },
        include: JOB_PUBLIC_INCLUDE,
        orderBy: { createdAt: 'desc' },
      }),
      computeEmployerStats(req.user.id),
    ]);

    return res.status(200).json({
      jobs: jobs.map((job) => serializeJob(job)),
      stats,
    });
  } catch (err) {
    return next(err);
  }
}

export async function getEmployerApplications(req, res, next) {
  try {
    const { jobId, status } = req.query;
    const where = {
      job: { employerId: req.user.id },
    };

    const cleanJobId = typeof jobId === 'string' ? jobId.trim() : '';
    if (cleanJobId) {
      where.jobId = cleanJobId;
    }

    const parsedStatus = parseApplicationStatus(status);
    if (!parsedStatus.empty) {
      if (!parsedStatus.value) {
        return res.status(400).json({
          error: 'ValidationError',
          message: `Invalid status. Allowed values: ${Object.values(APPLICATION_STATUS_LABELS).join(', ')}.`,
        });
      }
      where.status = parsedStatus.value;
    }

    const applications = await prisma.application.findMany({
      where,
      include: APPLICATION_EMPLOYER_INCLUDE,
      orderBy: { createdAt: 'desc' },
    });

    return res.status(200).json({
      applications: applications.map(serializeApplication),
      total: applications.length,
    });
  } catch (err) {
    return next(err);
  }
}

export async function updateApplicationStatus(req, res, next) {
  try {
    const { id } = req.params;
    const { status } = req.body ?? {};

    const parsedStatus = parseApplicationStatus(status);
    if (parsedStatus.empty || !parsedStatus.value) {
      return res.status(400).json({
        error: 'ValidationError',
        message: `status is required. Allowed values: ${Object.values(APPLICATION_STATUS_LABELS).join(', ')}.`,
      });
    }

    const existing = await prisma.application.findUnique({
      where: { id: id.trim() },
      include: {
        job: {
          select: { id: true, title: true, company: true, employerId: true },
        },
      },
    });

    if (!existing) {
      return res.status(404).json({
        error: 'Not Found',
        message: 'Application not found.',
      });
    }

    if (existing.job.employerId !== req.user.id) {
      return res.status(403).json({
        error: 'Forbidden',
        message: 'You can only update applications for your own job listings.',
      });
    }

    const updated = await prisma.application.update({
      where: { id: existing.id },
      data: { status: parsedStatus.value },
      include: APPLICATION_EMPLOYER_INCLUDE,
    });

    const displayStatus = APPLICATION_STATUS_LABELS[updated.status] || updated.status;
    const emailNotification = await sendApplicationStatusEmail({
      candidate: updated.candidate,
      job: updated.job,
      status: displayStatus,
    });

    const stats = await computeEmployerStats(req.user.id);

    return res.status(200).json({
      application: serializeApplication(updated),
      stats,
      emailNotification,
    });
  } catch (err) {
    if (err.code === 'P2023') {
      return res.status(404).json({ error: 'Not Found', message: 'Application not found.' });
    }
    return next(err);
  }
}
