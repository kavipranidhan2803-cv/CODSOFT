import nodemailer from 'nodemailer';
import { env } from '../config/env.js';

let cachedTransporter = null;
let cachedMode = null;

async function getTransporter() {
  if (cachedTransporter && cachedMode) {
    return { transporter: cachedTransporter, mode: cachedMode };
  }

  if (env.smtpHost && env.smtpUser && env.smtpPass) {
    cachedTransporter = nodemailer.createTransport({
      host: env.smtpHost,
      port: env.smtpPort,
      secure: env.smtpPort === 465,
      auth: {
        user: env.smtpUser,
        pass: env.smtpPass,
      },
    });
    cachedMode = 'smtp';
    return { transporter: cachedTransporter, mode: cachedMode };
  }

  if (env.useEthereal) {
    const testAccount = await nodemailer.createTestAccount();
    cachedTransporter = nodemailer.createTransport({
      host: testAccount.smtp.host,
      port: testAccount.smtp.port,
      secure: testAccount.smtp.secure,
      auth: {
        user: testAccount.user,
        pass: testAccount.pass,
      },
    });
    cachedMode = 'ethereal';
    return { transporter: cachedTransporter, mode: cachedMode };
  }

  return { transporter: null, mode: 'console' };
}

function logConsoleEmail({ to, subject, text }) {
  console.log('\n[mailer:console] ─────────────────────────────────────────');
  console.log(`  To      : ${to}`);
  console.log(`  From    : ${env.smtpFrom}`);
  console.log(`  Subject : ${subject}`);
  console.log(`  Body    : ${text.replace(/\r?\n/g, '\n            ')}`);
  console.log('[mailer:console] ─────────────────────────────────────────\n');
}

async function sendMailSafely({ to, subject, text, html }) {
  try {
    const { transporter, mode } = await getTransporter();

    if (!transporter || mode === 'console') {
      logConsoleEmail({ to, subject, text });
      return { sent: true, mode: 'console', previewUrl: null };
    }

    const info = await transporter.sendMail({
      from: env.smtpFrom,
      to,
      subject,
      text,
      html,
    });

    const previewUrl = mode === 'ethereal' ? nodemailer.getTestMessageUrl(info) || null : null;
    if (previewUrl) {
      console.log(`[mailer:ethereal] Preview URL for ${to}: ${previewUrl}`);
    } else {
      console.log(`[mailer:${mode}] Email sent to ${to} (messageId: ${info.messageId})`);
    }

    return { sent: true, mode, previewUrl };
  } catch (err) {
    console.warn(`[mailer] Transport failed (${err.message}). Falling back to console log.`);
    logConsoleEmail({ to, subject, text });
    return { sent: false, mode: 'console-fallback', previewUrl: null };
  }
}

export async function sendApplicationReceivedEmail({ candidate, employer, job, application }) {
  const candidateSubject = `Application received — ${job.title} at ${job.company}`;
  const candidateText = [
    `Hi ${candidate.name},`,
    '',
    `We received your application for "${job.title}" at ${job.company}.`,
    `Application ID: ${application.id}`,
    `Resume on file: ${application.resumeUrl}`,
    '',
    'The hiring team will review your profile and notify you of status updates.',
    '',
    '— JobPortal Team',
  ].join('\n');

  const candidateHtml = `
    <div style="font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif; line-height: 1.6; color: #0f172a;">
      <h2 style="color: #4f46e5;">Application Received</h2>
      <p>Hi <strong>${candidate.name}</strong>,</p>
      <p>Your application for <strong>${job.title}</strong> at <strong>${job.company}</strong> has been submitted successfully.</p>
      <p style="font-size: 13px; color: #475569;">Application ID: <code>${application.id}</code></p>
      <p>We'll email you whenever the hiring team updates your application status.</p>
      <p style="margin-top: 24px; color: #64748b;">— JobPortal Team</p>
    </div>
  `;

  const candidateResult = await sendMailSafely({
    to: candidate.email,
    subject: candidateSubject,
    text: candidateText,
    html: candidateHtml,
  });

  if (employer?.email) {
    const employerSubject = `New applicant for ${job.title}: ${candidate.name}`;
    const employerText = [
      `Hi ${employer.name || 'Hiring Team'},`,
      '',
      `${candidate.name} (${candidate.email}) just applied for "${job.title}".`,
      `Resume: ${application.resumeUrl}`,
      application.coverNote ? `Cover note: ${application.coverNote}` : '',
      '',
      'Log in to your Employer Dashboard to review and update their status.',
    ]
      .filter(Boolean)
      .join('\n');

    await sendMailSafely({
      to: employer.email,
      subject: employerSubject,
      text: employerText,
      html: `<div style="font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif; line-height: 1.6; color: #0f172a;"><h2 style="color: #4f46e5;">New Applicant Received</h2><p><strong>${candidate.name}</strong> (${candidate.email}) applied for <strong>${job.title}</strong>.</p><p>Visit your Employer Dashboard to review their resume and update status.</p></div>`,
    });
  }

  return candidateResult;
}

export async function sendApplicationStatusEmail({ candidate, job, status }) {
  const subject = `Application update for ${job.title} — ${status}`;
  const text = [
    `Hi ${candidate.name},`,
    '',
    `Your application status for "${job.title}" at ${job.company} has been updated to: ${status}.`,
    '',
    'Log in to your Candidate Dashboard to view the latest details.',
    '',
    '— JobPortal Team',
  ].join('\n');

  const html = `
    <div style="font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif; line-height: 1.6; color: #0f172a;">
      <h2 style="color: #4f46e5;">Application Status Updated</h2>
      <p>Hi <strong>${candidate.name}</strong>,</p>
      <p>Your application for <strong>${job.title}</strong> at <strong>${job.company}</strong> is now:</p>
      <p style="display: inline-block; padding: 6px 14px; border-radius: 999px; background: #eef2ff; color: #4338ca; font-weight: 600;">${status}</p>
      <p style="margin-top: 20px;">Visit your Candidate Dashboard for more details.</p>
      <p style="margin-top: 24px; color: #64748b;">— JobPortal Team</p>
    </div>
  `;

  return sendMailSafely({
    to: candidate.email,
    subject,
    text,
    html,
  });
}
