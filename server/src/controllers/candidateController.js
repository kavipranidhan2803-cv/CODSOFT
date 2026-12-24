import { ApplicationStatus } from '@prisma/client';
import { prisma } from '../config/db.js';
import { getUploadedResumeUrl } from '../middleware/upload.js';
import {
  APPLICATION_STATUS_LABELS,
  EXPERIENCE_LEVEL_LABELS,
  JOB_TYPE_LABELS,
  WORK_MODE_LABELS,
  serializeJob,
} from '../utils/jobEnums.js';
import { sendApplicationReceivedEmail } from '../utils/mailer.js';
import { PUBLIC_USER_SELECT } from '../utils/userSerializer.js';
import { JOB_PUBLIC_INCLUDE } from './jobController.js';

const CANDIDATE_APPLICATION_INCLUDE = {
  job: {
    include: {
      employer: {
        select: {
          id: true,
          name: true,
          companyName: true,
        },
      },
      _count: {
        select: { applications: true },
      },
    },
  },
};

function serializeCandidateApplication(app) {
  return {
    id: app.id,
    jobId: app.jobId,
    candidateId: app.candidateId,
    resumeUrl: app.resumeUrl,
    coverNote: app.coverNote || '',
    status: APPLICATION_STATUS_LABELS[app.status] || app.status,
    createdAt: app.createdAt,
    updatedAt: app.updatedAt,
    job: app.job
      ? {
          id: app.job.id,
          title: app.job.title,
          company: app.job.company,
          location: app.job.location,
          salaryRange: app.job.salaryRange,
          workMode: WORK_MODE_LABELS[app.job.workMode] || app.job.workMode,
          jobType: JOB_TYPE_LABELS[app.job.jobType] || app.job.jobType,
          experienceLevel:
            EXPERIENCE_LEVEL_LABELS[app.job.experienceLevel] || app.job.experienceLevel,
          applicantCount: app.job._count?.applications ?? 0,
        }
      : undefined,
  };
}

export async function applyToJob(req, res, next) {
  try {
    const { id } = req.params;
    const jobId = typeof id === 'string' ? id.trim() : '';

    const job = await prisma.job.findUnique({
      where: { id: jobId },
      include: {
        employer: {
          select: {
            id: true,
            name: true,
            email: true,
            companyName: true,
          },
        },
      },
    });

    if (!job) {
      return res.status(404).json({
        error: 'Not Found',
        message: 'Job listing not found.',
      });
    }

    const existing = await prisma.application.findUnique({
      where: {
        jobId_candidateId: {
          jobId: job.id,
          candidateId: req.user.id,
        },
      },
      select: { id: true },
    });

    if (existing) {
      return res.status(409).json({
        error: 'Conflict',
        message: 'You have already applied to this job.',
      });
    }

    const uploadedUrl = getUploadedResumeUrl(req.file);
    const bodyResumeUrl =
      typeof req.body?.resumeUrl === 'string' ? req.body.resumeUrl.trim() : '';
    const profileResumeUrl = (req.user.resumeUrl || '').trim();
    const useProfileResume = String(req.body?.useProfileResume || '') !== 'false';

    const finalResumeUrl =
      uploadedUrl || bodyResumeUrl || (useProfileResume ? profileResumeUrl : '');

    if (!finalResumeUrl) {
      return res.status(400).json({
        error: 'ValidationError',
        message: 'Please upload a PDF/DOC/DOCX resume or save a default resume on your profile.',
      });
    }

    const coverNote =
      typeof req.body?.coverNote === 'string' ? req.body.coverNote.trim().slice(0, 2000) : '';

    const application = await prisma.application.create({
      data: {
        jobId: job.id,
        candidateId: req.user.id,
        resumeUrl: finalResumeUrl,
        coverNote,
        status: ApplicationStatus.Applied,
      },
      include: CANDIDATE_APPLICATION_INCLUDE,
    });

    const emailNotification = await sendApplicationReceivedEmail({
      candidate: req.user,
      employer: job.employer,
      job,
      application,
    });

    return res.status(201).json({
      application: serializeCandidateApplication(application),
      emailNotification,
    });
  } catch (err) {
    if (err.code === 'P2002') {
      return res.status(409).json({
        error: 'Conflict',
        message: 'You have already applied to this job.',
      });
    }
    if (err.code === 'P2023') {
      return res.status(404).json({
        error: 'Not Found',
        message: 'Job listing not found.',
      });
    }
    return next(err);
  }
}

export async function getCandidateApplications(req, res, next) {
  try {
    const [applications, candidateWithSaved] = await Promise.all([
      prisma.application.findMany({
        where: { candidateId: req.user.id },
        include: CANDIDATE_APPLICATION_INCLUDE,
        orderBy: { createdAt: 'desc' },
      }),
      prisma.user.findUnique({
        where: { id: req.user.id },
        select: { _count: { select: { savedJobs: true } } },
      }),
    ]);

    let shortlisted = 0;
    let interviews = 0;
    for (const app of applications) {
      if (app.status === ApplicationStatus.Shortlisted) shortlisted += 1;
      if (app.status === ApplicationStatus.Interview) interviews += 1;
    }

    return res.status(200).json({
      applications: applications.map(serializeCandidateApplication),
      stats: {
        total: applications.length,
        shortlisted,
        interviews,
        saved: candidateWithSaved?._count?.savedJobs ?? 0,
      },
    });
  } catch (err) {
    return next(err);
  }
}

export async function getCandidateSavedJobs(req, res, next) {
  try {
    const candidate = await prisma.user.findUnique({
      where: { id: req.user.id },
      select: {
        savedJobs: {
          include: JOB_PUBLIC_INCLUDE,
          orderBy: { createdAt: 'desc' },
        },
      },
    });

    const jobs = (candidate?.savedJobs || []).map((job) =>
      serializeJob(job, { isSaved: true })
    );

    return res.status(200).json({
      jobs,
      total: jobs.length,
    });
  } catch (err) {
    return next(err);
  }
}

export async function updateCandidateProfile(req, res, next) {
  try {
    const data = {};

    if (req.body?.name !== undefined) {
      const cleanName = typeof req.body.name === 'string' ? req.body.name.trim() : '';
      if (!cleanName || cleanName.length < 2) {
        return res.status(400).json({
          error: 'ValidationError',
          message: 'Name must be at least 2 characters.',
        });
      }
      data.name = cleanName;
    }

    if (req.body?.bio !== undefined) {
      const cleanBio = typeof req.body.bio === 'string' ? req.body.bio.trim().slice(0, 1000) : '';
      data.bio = cleanBio;
    }

    if (req.file) {
      data.resumeUrl = getUploadedResumeUrl(req.file);
    } else if (req.body?.resumeUrl !== undefined) {
      const cleanUrl = typeof req.body.resumeUrl === 'string' ? req.body.resumeUrl.trim() : '';
      data.resumeUrl = cleanUrl;
    }

    if (Object.keys(data).length === 0) {
      return res.status(400).json({
        error: 'ValidationError',
        message: 'Provide at least one field (name, bio, or resume) to update.',
      });
    }

    const user = await prisma.user.update({
      where: { id: req.user.id },
      data,
      select: PUBLIC_USER_SELECT,
    });

    return res.status(200).json({
      user,
    });
  } catch (err) {
    return next(err);
  }
}
