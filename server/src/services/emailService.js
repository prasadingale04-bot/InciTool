const nodemailer = require('nodemailer');
const User = require('../models/User');
const Case = require('../models/Case');
const Report = require('../models/Report');
const EmailLog = require('../models/EmailLog');
const { renderEmail } = require('../templates/emailTemplates');

// ---------------------------------------------------------------------------
// Transport — Resend via SMTP (https://resend.com)
// Credentials come exclusively from backend environment variables.
// ---------------------------------------------------------------------------

let transporter = null;

const getTransporter = () => {
  if (transporter) return transporter;

  // Short timeouts — several PaaS providers block SMTP ports entirely,
  // so we fail fast and fall back to the Resend HTTPS API.
  const socketOpts = {
    connectionTimeout: 10000,
    greetingTimeout: 10000,
    socketTimeout: 20000,
  };

  // Gmail SMTP takes priority when configured (no domain needed)
  if (process.env.GMAIL_USER && process.env.GMAIL_APP_PASSWORD) {
    transporter = nodemailer.createTransport({
      host: 'smtp.gmail.com',
      port: 587,
      secure: false,
      requireTLS: true,
      ...socketOpts,
      auth: {
        user: process.env.GMAIL_USER,
        pass: process.env.GMAIL_APP_PASSWORD,
      },
    });
    return transporter;
  }

  if (!process.env.RESEND_API_KEY) return null;
  transporter = nodemailer.createTransport({
    host: 'smtp.resend.com',
    port: 587,
    secure: false,
    requireTLS: true,
    ...socketOpts,
    auth: {
      user: 'resend',
      pass: process.env.RESEND_API_KEY,
    },
  });
  return transporter;
};

// Resend HTTPS API — works on hosts that block outbound SMTP ports (Render etc.)
const sendViaResendApi = async ({ to, subject, html }) => {
  const res = await fetch('https://api.resend.com/emails', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${process.env.RESEND_API_KEY}`,
    },
    body: JSON.stringify({
      from: process.env.RESEND_FROM || 'InciTool <onboarding@resend.dev>',
      to: [to],
      subject,
      html,
    }),
  });
  if (!res.ok) {
    const body = await res.text().catch(() => '');
    throw new Error(`Resend API ${res.status}: ${body.slice(0, 200)}`);
  }
};

const isEmailConfigured = () =>
  Boolean((process.env.GMAIL_USER && process.env.GMAIL_APP_PASSWORD) || process.env.RESEND_API_KEY);

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const isValidEmail = (email) => typeof email === 'string' && EMAIL_REGEX.test(email);

const FROM_ADDRESS = () => {
  if (process.env.EMAIL_FROM) return process.env.EMAIL_FROM;
  if (process.env.GMAIL_USER) {
    const name = process.env.EMAIL_FROM_NAME || 'InciTool';
    return `${name} <${process.env.GMAIL_USER}>`;
  }
  return 'InciTool <onboarding@resend.dev>';
};

// ---------------------------------------------------------------------------
// Low-level send — validates, dedupes, logs, and NEVER throws so that email
// delivery can never break the primary application workflow.
// ---------------------------------------------------------------------------

const DEDUP_WINDOW_MS = 15 * 60 * 1000; // 15 minutes

const sendEmail = async ({
  to,
  subject,
  html,
  text,
  type = 'generic',
  userId = null,
  caseId = null,
  reportId = null,
  dedupKey = null,
}) => {
  const meta = { to, type, userId, caseId, reportId, dedupKey };

  try {
    if (!isValidEmail(to)) {
      await EmailLog.create({ ...meta, status: 'skipped', error: 'Invalid recipient email' });
      return { success: false, reason: 'invalid_email' };
    }

    if (!isEmailConfigured()) {
      console.warn(`[email] No email provider configured — skipping "${type}" to ${to}`);
      await EmailLog.create({ ...meta, status: 'skipped', error: 'Email provider not configured' });
      return { success: false, reason: 'not_configured' };
    }

    // Prevent duplicate notifications for the same event
    if (dedupKey) {
      const recent = await EmailLog.findOne({
        dedupKey,
        status: 'sent',
        createdAt: { $gt: new Date(Date.now() - DEDUP_WINDOW_MS) },
      }).lean();
      if (recent) {
        return { success: true, deduplicated: true };
      }
    }

    const transport = getTransporter();
    try {
      await transport.sendMail({
        from: FROM_ADDRESS(),
        to,
        subject,
        html,
        text: text || subject,
      });
    } catch (smtpErr) {
      // SMTP blocked/failing (common on PaaS) → fall back to Resend HTTPS API
      if (!process.env.RESEND_API_KEY) throw smtpErr;
      console.warn(`[email] SMTP failed (${smtpErr.message}) — retrying via Resend API`);
      await sendViaResendApi({ to, subject, html });
    }

    await EmailLog.create({ ...meta, subject, status: 'sent' });
    return { success: true };
  } catch (error) {
    console.error(`[email] Failed to send "${type}" to ${to}:`, error.message);
    try {
      await EmailLog.create({ ...meta, subject, status: 'failed', error: error.message });
    } catch (logErr) {
      console.error('[email] Failed to write EmailLog:', logErr.message);
    }
    return { success: false, reason: 'send_failed' };
  }
};

// ---------------------------------------------------------------------------
// Preferences — essential security emails always send; everything else
// respects the user's emailPreferences on the User document.
// ---------------------------------------------------------------------------

const SECURITY_TYPES = new Set([
  'registration_confirmation',
  'email_verification',
  'otp_verification',
  'password_reset',
]);

const PREF_KEY_BY_TYPE = {
  report_submission_confirmation: 'caseUpdates',
  case_status_update: 'caseUpdates',
  request_additional_info: 'caseUpdates',
  case_resolution: 'caseUpdates',
  new_message: 'messages',
  additional_info_received: 'messages',
  case_assignment: 'assignments',
  case_reassignment: 'assignments',
  investigation_deadline_reminder: 'assignments',
  case_escalation: 'managementAlerts',
  new_incident_report: 'managementAlerts',
  case_awaiting_review: 'managementAlerts',
  case_closure: 'managementAlerts',
  pending_action_reminder: 'managementAlerts',
  counselling_request_received: 'assignments',
  counselling_appointment_assigned: 'assignments',
  counselling_request_accepted: 'caseUpdates',
  counselling_request_rejected: 'caseUpdates',
  counselling_appointment_confirmed: 'caseUpdates',
  counselling_appointment_rescheduled: 'caseUpdates',
  counselling_appointment_cancelled: 'caseUpdates',
  counselling_appointment_reminder: 'caseUpdates',
  counselling_new_message: 'messages',
  counselling_followup_reminder: 'assignments',
  feedback_submitted: 'caseUpdates',
  feedback_response: 'caseUpdates',
  feedback_under_review: 'caseUpdates',
  feedback_action_required: 'caseUpdates',
  feedback_action_taken: 'caseUpdates',
  feedback_completed: 'caseUpdates',
};

const isEmailAllowedForUser = (user, type) => {
  if (SECURITY_TYPES.has(type)) return true;
  const prefs = user?.emailPreferences || {};
  if (prefs.enabled === false) return false;
  const key = PREF_KEY_BY_TYPE[type];
  if (key && prefs[key] === false) return false;
  return true;
};

// Render + preference-check + send for a single user document.
const notifyUser = async (user, type, vars = {}, opts = {}) => {
  if (!user || !user.email) return { success: false, reason: 'no_user' };
  if (!isEmailAllowedForUser(user, type)) {
    return { success: false, reason: 'preferences_disabled' };
  }
  const { subject, html } = renderEmail(type, vars);
  return sendEmail({
    to: user.email,
    subject,
    html,
    type,
    userId: user._id || null,
    caseId: opts.caseId || null,
    reportId: opts.reportId || null,
    dedupKey: opts.dedupKey || null,
  });
};

const notifyUsers = async (users, type, vars, opts = {}) => {
  const results = [];
  for (const user of users) {
    // vars may be a function of user for personalization
    const v = typeof vars === 'function' ? vars(user) : vars;
    results.push(await notifyUser(user, type, v, opts));
  }
  return results;
};

const getActiveCoordinators = () =>
  User.find({ role: 'coordinator', isActive: true }).lean();

const getUserById = (id) => User.findById(id).lean();

// ---------------------------------------------------------------------------
// Event helpers — called from controllers after the primary DB work succeeds.
// All are safe to call without await (they never throw).
// ---------------------------------------------------------------------------

const CASE_STATUS_LABELS = {
  submitted: 'Submitted',
  under_review: 'Under Review',
  active: 'Active',
  assigned: 'Assigned',
  investigation_in_progress: 'Investigation In Progress',
  awaiting_information: 'Awaiting Information',
  resolved: 'Resolved',
  closed: 'Closed',
  archived: 'Archived',
};

const reportConfirmation = async (report) => {
  if (!report || report.anonymous || !report.reporterId) return;
  const reporter = await getUserById(report.reporterId);
  return notifyUser(reporter, 'report_submission_confirmation', {
    name: reporter?.name,
    reportNumber: report.reportNumber,
  }, { reportId: report._id });
};

const coordinatorsNewReport = async (report) => {
  const coordinators = await getActiveCoordinators();
  const reportDoc = await Report.findById(report._id || report).lean().catch(() => report);
  return notifyUsers(coordinators, 'new_incident_report', {
    reportNumber: reportDoc?.reportNumber,
    caseNumber: null,
    category: reportDoc?.category,
  }, { reportId: reportDoc?._id || report?._id || null });
};

const caseAssigned = async (caseRecord, counsellor, { reassigned = false, actorName } = {}) => {
  if (!counsellor) return;
  const type = reassigned ? 'case_reassignment' : 'case_assignment';
  return notifyUser(counsellor, type, {
    name: counsellor.name,
    caseNumber: caseRecord.caseNumber,
    assignedBy: actorName,
  }, { caseId: caseRecord._id, dedupKey: `${type}-${caseRecord._id}-${counsellor._id}` });
};

// Status change fan-out: reporter (identified only) + coordinators on key events.
const caseStatusChanged = async (caseRecord, previousStatus, newStatus, actorName) => {
  const statusLabel = CASE_STATUS_LABELS[newStatus] || newStatus;
  const jobs = [];

  // Reporter-facing emails (never for anonymous reports — identity protected)
  const report = await Report.findById(caseRecord.reportId).populate('reporterId', 'name email emailPreferences').lean();
  const reporter = report?.reporterId;
  if (report && !report.anonymous && reporter?.email) {
    if (newStatus === 'awaiting_information') {
      jobs.push(notifyUser(reporter, 'request_additional_info', {
        name: reporter.name,
        caseNumber: caseRecord.caseNumber,
      }, { caseId: caseRecord._id, dedupKey: `reqinfo-${caseRecord._id}-${newStatus}` }));
    } else if (['resolved', 'closed'].includes(newStatus)) {
      jobs.push(notifyUser(reporter, 'case_resolution', {
        name: reporter.name,
        caseNumber: caseRecord.caseNumber,
        outcome: statusLabel,
      }, { caseId: caseRecord._id, dedupKey: `resolution-${caseRecord._id}` }));
    } else if (newStatus !== previousStatus) {
      jobs.push(notifyUser(reporter, 'case_status_update', {
        name: reporter.name,
        caseNumber: caseRecord.caseNumber,
        statusLabel,
      }, { caseId: caseRecord._id, dedupKey: `status-${caseRecord._id}-${newStatus}` }));
    }
  }

  // Coordinator-facing emails
  const coordinators = await getActiveCoordinators();
  if (newStatus === 'resolved') {
    jobs.push(notifyUsers(coordinators, 'case_awaiting_review', {
      caseNumber: caseRecord.caseNumber,
    }, { caseId: caseRecord._id, dedupKey: `review-${caseRecord._id}` }));
  }
  if (newStatus === 'closed') {
    jobs.push(notifyUsers(coordinators, 'case_closure', {
      caseNumber: caseRecord.caseNumber,
    }, { caseId: caseRecord._id, dedupKey: `closure-${caseRecord._id}` }));
  }

  await Promise.allSettled(jobs);
};

const casePriorityEscalated = async (caseRecord, priority, actorName) => {
  if (!['high', 'critical'].includes(priority)) return;
  const recipients = [];
  if (caseRecord.assignedCounsellor) {
    const c = await getUserById(caseRecord.assignedCounsellor);
    if (c) recipients.push(c);
  }
  recipients.push(...await getActiveCoordinators());
  await notifyUsers(recipients, 'case_escalation', (user) => ({
    name: user.name,
    caseNumber: caseRecord.caseNumber,
    priority,
  }), { caseId: caseRecord._id, dedupKey: `escalation-${caseRecord._id}-${priority}` });
};

const newMessage = async (caseRecord, receiver, { additionalInfo = false } = {}) => {
  if (!receiver) return;
  const type = additionalInfo ? 'additional_info_received' : 'new_message';
  return notifyUser(receiver, type, {
    name: receiver.name,
    caseNumber: caseRecord.caseNumber,
  }, { caseId: caseRecord._id, dedupKey: `${type}-${caseRecord._id}-${Date.now()}` });
};

// ---------------------------------------------------------------------------
// Scheduled reminders — deadline reminders for counsellors and pending-action
// reminders for coordinators. Invoked by a periodic job in server.js.
// ---------------------------------------------------------------------------

const REMINDER_INTERVAL_NOTE = 'deduped daily via dedupKey';

const runEmailReminders = async () => {
  if (!isEmailConfigured()) return { sent: 0, reason: 'not_configured' };
  const now = new Date();
  const dayStamp = now.toISOString().slice(0, 10);
  let sent = 0;

  // 1. Investigation deadline reminders — cases with a dueDate within 24h or overdue
  const deadlineCases = await Case.find({
    dueDate: { $ne: null, $lte: new Date(now.getTime() + 24 * 60 * 60 * 1000) },
    status: { $in: ['assigned', 'investigation_in_progress', 'awaiting_information', 'active', 'under_review'] },
    assignedCounsellor: { $ne: null },
  }).lean();

  for (const c of deadlineCases) {
    const counsellor = await getUserById(c.assignedCounsellor);
    const res = await notifyUser(counsellor, 'investigation_deadline_reminder', {
      name: counsellor?.name,
      caseNumber: c.caseNumber,
      dueDate: c.dueDate,
    }, { caseId: c._id, dedupKey: `deadline-${c._id}-${dayStamp}` });
    if (res?.success) sent += 1;
  }

  // 2. Pending action reminders — cases awaiting information for > 48h
  const staleThreshold = new Date(now.getTime() - 48 * 60 * 60 * 1000);
  const pendingCases = await Case.find({
    status: 'awaiting_information',
    updatedAt: { $lt: staleThreshold },
  }).lean();

  const coordinators = await getActiveCoordinators();
  for (const c of pendingCases) {
    const res = await notifyUsers(coordinators, 'pending_action_reminder', {
      caseNumber: c.caseNumber,
      reason: 'Case has been awaiting reporter information for over 48 hours',
    }, { caseId: c._id, dedupKey: `pending-${c._id}-${dayStamp}` });
    if (res.some((r) => r?.success)) sent += 1;
  }

  return { sent, note: REMINDER_INTERVAL_NOTE };
};

// Backwards-compatible low-level export used by authController
const sendRawEmail = sendEmail;

module.exports = {
  sendEmail,
  sendRawEmail,
  notifyUser,
  notifyUsers,
  isEmailConfigured,
  isEmailAllowedForUser,
  // event helpers
  reportConfirmation,
  coordinatorsNewReport,
  caseAssigned,
  caseStatusChanged,
  casePriorityEscalated,
  newMessage,
  runEmailReminders,
};
