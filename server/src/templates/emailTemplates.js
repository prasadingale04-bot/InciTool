// Reusable HTML email templates for InciTool.
// Table-based layout for compatibility with Gmail, Outlook and other clients.
// Brand palette: navy #0F2942, teal #1E6B7B, canvas #F4F7FA.

const APP_NAME = 'InciTool';

const escapeHtml = (s) =>
  String(s ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');

const baseLayout = ({ preheader = '', heading, bodyHtml, ctaText, ctaUrl, reference }) => {
  const appUrl = process.env.APP_URL || process.env.CLIENT_URL || '';
  const year = new Date().getFullYear();
  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <meta http-equiv="X-UA-Compatible" content="IE=edge">
  <title>${escapeHtml(heading)}</title>
</head>
<body style="margin:0;padding:0;background-color:#F4F7FA;font-family:Arial,Helvetica,sans-serif;">
  ${preheader ? `<div style="display:none;max-height:0;overflow:hidden;">${escapeHtml(preheader)}</div>` : ''}
  <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background-color:#F4F7FA;padding:32px 16px;">
    <tr>
      <td align="center">
        <table role="presentation" width="600" cellpadding="0" cellspacing="0" style="max-width:600px;width:100%;background-color:#FFFFFF;border:1px solid #DCE4EC;border-radius:8px;overflow:hidden;">
          <!-- Header -->
          <tr>
            <td style="background-color:#0F2942;padding:24px 32px;">
              <table role="presentation" width="100%" cellpadding="0" cellspacing="0">
                <tr>
                  <td>
                    ${appUrl ? `<img src="${escapeHtml(appUrl)}/logo.png" width="200" alt="${APP_NAME}" style="display:block;border:0;max-width:200px;height:auto;">` : `<span style="font-size:22px;font-weight:bold;color:#FFFFFF;letter-spacing:1px;">&#9878; ${APP_NAME}</span>`}
                    <div style="font-size:11px;color:#B9C7D8;letter-spacing:2px;text-transform:uppercase;margin-top:6px;">Confidential Incident Reporting</div>
                  </td>
                  <td align="right" style="font-size:11px;color:#B9C7D8;">Secure Notification</td>
                </tr>
              </table>
            </td>
          </tr>
          <!-- Body -->
          <tr>
            <td style="padding:32px;">
              <h1 style="margin:0 0 8px;font-size:20px;color:#0F2942;">${escapeHtml(heading)}</h1>
              ${reference ? `<p style="margin:0 0 20px;font-size:13px;color:#5A6B7C;">Reference: <strong style="color:#1E6B7B;">${escapeHtml(reference)}</strong></p>` : '<div style="margin-bottom:20px;"></div>'}
              ${bodyHtml}
              ${ctaUrl && ctaText ? `
              <table role="presentation" cellpadding="0" cellspacing="0" style="margin:28px 0 8px;">
                <tr>
                  <td style="background-color:#1E6B7B;border-radius:6px;">
                    <a href="${escapeHtml(ctaUrl)}" style="display:inline-block;padding:12px 28px;font-size:14px;font-weight:bold;color:#FFFFFF;text-decoration:none;">${escapeHtml(ctaText)}</a>
                  </td>
                </tr>
              </table>
              <p style="margin:8px 0 0;font-size:12px;color:#5A6B7C;">Or copy this link into your browser:<br><a href="${escapeHtml(ctaUrl)}" style="color:#1E6B7B;word-break:break-all;">${escapeHtml(ctaUrl)}</a></p>` : ''}
            </td>
          </tr>
          <!-- Confidentiality notice -->
          <tr>
            <td style="background-color:#E8EEFF;border-top:1px solid #DCE4EC;padding:16px 32px;">
              <p style="margin:0;font-size:11px;line-height:1.6;color:#2B3A67;">
                <strong>Confidentiality Notice:</strong> This message contains confidential information intended only for the authorized recipient.
                It may include sensitive incident-related information. Do not forward, copy, or share this message. If you received it in error,
                please notify the sender and delete it immediately.
              </p>
            </td>
          </tr>
          <!-- Footer -->
          <tr>
            <td style="background-color:#0F2942;padding:20px 32px;text-align:center;">
              <p style="margin:0 0 4px;font-size:12px;color:#B9C7D8;">
                ${APP_NAME} &mdash; Secure Confidential Incident Management
              </p>
              <p style="margin:0;font-size:11px;color:#7E93AC;">
                This is an automated notification. Please do not reply to this email.<br>
                &copy; ${year} ${APP_NAME}. All rights reserved.
              </p>
            </td>
          </tr>
        </table>
      </td>
    </tr>
  </table>
</body>
</html>`;
};

const greeting = (name) =>
  `<p style="margin:0 0 16px;font-size:14px;color:#16202A;line-height:1.6;">Hello ${escapeHtml(name || 'there')},</p>`;

const message = (text) =>
  `<p style="margin:0 0 16px;font-size:14px;color:#16202A;line-height:1.6;">${escapeHtml(text)}</p>`;

const detailTable = (rows) => {
  if (!rows || !rows.length) return '';
  const items = rows
    .filter((r) => r && r.value)
    .map(
      (r) => `<tr>
        <td style="padding:8px 12px;font-size:12px;font-weight:bold;color:#5A6B7C;border-bottom:1px solid #EDF1F5;width:40%;">${escapeHtml(r.label)}</td>
        <td style="padding:8px 12px;font-size:13px;color:#16202A;border-bottom:1px solid #EDF1F5;">${escapeHtml(r.value)}</td>
      </tr>`
    )
    .join('');
  return `<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="border:1px solid #DCE4EC;border-radius:6px;margin:0 0 8px;">${items}</table>`;
};

const appUrl = () => process.env.APP_URL || process.env.CLIENT_URL || '';

// ---------------------------------------------------------------------------
// Templates — each returns { subject, html }
// All messages are deliberately generic: no incident descriptions, no
// anonymous reporter identity, no investigation notes or evidence.
// ---------------------------------------------------------------------------

// Counselling notifications — deliberately generic: appointment reference and
// secure login link only. Never include session content, notes, or categories
// beyond a neutral label.
const counsellingNotice = ({ name, heading, text, ctaText = 'Open InciTool', ctaPath = '/dashboard' }) => ({
  subject: `${heading} — InciTool Counselling`,
  html: baseLayout({
    preheader: heading,
    heading,
    bodyHtml: greeting(name) + message(text),
    ctaText,
    ctaUrl: `${appUrl()}${ctaPath}`,
  }),
});

const templates = {
  counselling_request_received: ({ name, appointmentId }) =>
    counsellingNotice({
      name,
      heading: 'New Counselling Request',
      text: `A new confidential counselling request (${appointmentId || 'pending'}) needs a counsellor assigned. Please sign in to the coordinator dashboard to assign it.`,
      ctaText: 'Assign Counsellor',
      ctaPath: '/dashboard/coordinator/counselling',
    }),
  counselling_appointment_assigned: ({ name, appointmentId }) =>
    counsellingNotice({
      name,
      heading: 'Counselling Appointment Assigned',
      text: `Counselling request ${appointmentId || ''} has been assigned to you. Please sign in to review and respond.`,
      ctaText: 'View Request',
      ctaPath: '/dashboard/counsellor/counselling',
    }),
  counselling_request_accepted: ({ name, appointmentId }) =>
    counsellingNotice({
      name,
      heading: 'Counselling Request Accepted',
      text: `Good news — your counselling request ${appointmentId || ''} has been accepted. Please sign in to view details and confirm a session time.`,
      ctaPath: '/dashboard/reporter/counselling',
    }),
  counselling_request_rejected: ({ name, appointmentId }) =>
    counsellingNotice({
      name,
      heading: 'Counselling Request Update',
      text: `Your counselling request ${appointmentId || ''} could not be accommodated. Please sign in for details or to submit a new request.`,
      ctaPath: '/dashboard/reporter/counselling',
    }),
  counselling_appointment_confirmed: ({ name, appointmentId }) =>
    counsellingNotice({
      name,
      heading: 'Appointment Confirmed',
      text: `Your counselling appointment ${appointmentId || ''} has been confirmed. Please sign in to view the scheduled date and time.`,
      ctaPath: '/dashboard/reporter/counselling',
    }),
  counselling_appointment_rescheduled: ({ name, appointmentId }) =>
    counsellingNotice({
      name,
      heading: 'Appointment Rescheduled',
      text: `Your counselling appointment ${appointmentId || ''} has been rescheduled. Please sign in to view the updated schedule.`,
      ctaPath: '/dashboard/reporter/counselling',
    }),
  counselling_appointment_cancelled: ({ name, appointmentId }) =>
    counsellingNotice({
      name,
      heading: 'Appointment Cancelled',
      text: `Your counselling appointment ${appointmentId || ''} has been cancelled. Please sign in if you would like to request a new session.`,
      ctaPath: '/dashboard/reporter/counselling',
    }),
  counselling_appointment_reminder: ({ name, appointmentId }) =>
    counsellingNotice({
      name,
      heading: 'Upcoming Appointment Reminder',
      text: `This is a reminder about your upcoming counselling appointment ${appointmentId || ''}. Please sign in to confirm or reschedule if needed.`,
      ctaPath: '/dashboard/reporter/counselling',
    }),
  counselling_new_message: ({ name, appointmentId }) =>
    counsellingNotice({
      name,
      heading: 'New Private Message',
      text: `You have a new private message regarding counselling appointment ${appointmentId || ''}. Please sign in to read it.`,
      ctaPath: '/dashboard/reporter/counselling',
    }),
  counselling_followup_reminder: ({ name, appointmentId }) =>
    counsellingNotice({
      name,
      heading: 'Follow-up Requested',
      text: `A follow-up has been requested for counselling appointment ${appointmentId || ''}. Please sign in to schedule the next session.`,
      ctaPath: '/dashboard/counsellor/counselling',
    }),

  // ---- Employee feedback ----
  feedback_submitted: ({ name, feedbackId }) =>
    counsellingNotice({
      name,
      heading: 'Feedback Submitted',
      text: `Thank you for your feedback (${feedbackId || ''}). It has been received and will be reviewed by the team.`,
      ctaText: 'View My Feedback',
      ctaPath: '/dashboard/reporter/feedback',
    }),
  feedback_response: ({ name, feedbackId }) =>
    counsellingNotice({
      name,
      heading: 'Feedback Response',
      text: `Management has responded to your feedback ${feedbackId || ''}. Please sign in to read the response.`,
      ctaText: 'View Response',
      ctaPath: '/dashboard/reporter/feedback',
    }),
  feedback_under_review: ({ name, feedbackId }) =>
    counsellingNotice({
      name,
      heading: 'Feedback Under Review',
      text: `Your feedback ${feedbackId || ''} is now under review.`,
      ctaPath: '/dashboard/reporter/feedback',
    }),
  feedback_action_required: ({ name, feedbackId }) =>
    counsellingNotice({
      name,
      heading: 'Feedback Update',
      text: `Your feedback ${feedbackId || ''} has been reviewed and action is being planned.`,
      ctaPath: '/dashboard/reporter/feedback',
    }),
  feedback_action_taken: ({ name, feedbackId }) =>
    counsellingNotice({
      name,
      heading: 'Action Taken',
      text: `Action has been taken on your feedback ${feedbackId || ''}. Please sign in for details.`,
      ctaPath: '/dashboard/reporter/feedback',
    }),
  feedback_completed: ({ name, feedbackId }) =>
    counsellingNotice({
      name,
      heading: 'Feedback Completed',
      text: `Your feedback ${feedbackId || ''} has been marked completed. Thank you for helping us improve.`,
      ctaPath: '/dashboard/reporter/feedback',
    }),

  registration_confirmation: ({ name }) => ({
    subject: 'Welcome to InciTool — Account Created',
    html: baseLayout({
      preheader: 'Your InciTool account has been created successfully.',
      heading: 'Welcome to InciTool',
      bodyHtml:
        greeting(name) +
        message('Your account has been created successfully. You can now sign in to submit confidential incident reports and track their progress securely.') +
        detailTable([{ label: 'Account', value: 'Active' }]),
      ctaText: 'Sign In to InciTool',
      ctaUrl: `${appUrl()}/login`,
    }),
  }),

  email_verification: ({ name, verificationUrl }) => ({
    subject: 'Verify Your Email Address — InciTool',
    html: baseLayout({
      preheader: 'Please verify your email address to activate your InciTool account.',
      heading: 'Verify Your Email Address',
      bodyHtml:
        greeting(name) +
        message('Thank you for registering with InciTool. Please verify your email address to activate your account. This link expires in 24 hours.') ,
      ctaText: 'Verify Email Address',
      ctaUrl: verificationUrl,
    }),
  }),

  otp_verification: ({ name, code }) => ({
    subject: 'Your InciTool Verification Code',
    html: baseLayout({
      preheader: `Your verification code is ${code}.`,
      heading: 'Verification Code',
      bodyHtml:
        greeting(name) +
        message('Use the following verification code to complete your sign-in. This code is valid for a limited time.') +
        `<div style="text-align:center;margin:24px 0;">
          <span style="display:inline-block;padding:14px 32px;font-size:28px;font-weight:bold;letter-spacing:8px;color:#0F2942;background-color:#F4F7FA;border:1px solid #DCE4EC;border-radius:8px;">${escapeHtml(code)}</span>
        </div>` +
        message('If you did not request this code, please ignore this email or contact support.'),
    }),
  }),

  password_reset: ({ name, resetUrl }) => ({
    subject: 'Password Reset Request — InciTool',
    html: baseLayout({
      preheader: 'A password reset was requested for your InciTool account.',
      heading: 'Reset Your Password',
      bodyHtml:
        greeting(name) +
        message('We received a request to reset the password for your InciTool account. Click the button below to choose a new password. This link expires in 1 hour.') +
        message('If you did not request a password reset, you can safely ignore this email — your password will remain unchanged.'),
      ctaText: 'Reset Password',
      ctaUrl: resetUrl,
    }),
  }),

  report_submission_confirmation: ({ name, reportNumber }) => ({
    subject: `Report Received — ${reportNumber}`,
    html: baseLayout({
      preheader: `We have received your incident report ${reportNumber}.`,
      heading: 'Report Received',
      reference: reportNumber,
      bodyHtml:
        greeting(name) +
        message('Thank you for submitting your report. Your submission has been received and will be reviewed by a Confidential Counsellor. You can track its progress from your dashboard at any time.') +
        detailTable([{ label: 'Report Reference', value: reportNumber }]),
      ctaText: 'Track Your Report',
      ctaUrl: `${appUrl()}/dashboard/reporter/my-reports`,
    }),
  }),

  case_status_update: ({ name, caseNumber, statusLabel }) => ({
    subject: `Case Status Update — ${caseNumber}`,
    html: baseLayout({
      preheader: `The status of your case ${caseNumber} has been updated.`,
      heading: 'Case Status Update',
      reference: caseNumber,
      bodyHtml:
        greeting(name) +
        message('There has been an update to the status of the incident report you submitted.') +
        detailTable([{ label: 'Case Reference', value: caseNumber }, { label: 'New Status', value: statusLabel }]),
      ctaText: 'View Case Status',
      ctaUrl: `${appUrl()}/dashboard/reporter/my-reports`,
    }),
  }),

  request_additional_info: ({ name, caseNumber }) => ({
    subject: `Additional Information Required — ${caseNumber}`,
    html: baseLayout({
      preheader: `The investigation team requires additional information for case ${caseNumber}.`,
      heading: 'Additional Information Required',
      reference: caseNumber,
      bodyHtml:
        greeting(name) +
        message('The Confidential Counsellor handling your case has requested additional information. Please sign in to your dashboard and check the secure messages thread for details.') +
        message('Your response will be treated with the same confidentiality as your original report.'),
      ctaText: 'Open Secure Messages',
      ctaUrl: `${appUrl()}/dashboard/reporter/my-reports`,
    }),
  }),

  case_resolution: ({ name, caseNumber, outcome }) => ({
    subject: `Case Resolution — ${caseNumber}`,
    html: baseLayout({
      preheader: `Your case ${caseNumber} has been resolved.`,
      heading: 'Case Resolved',
      reference: caseNumber,
      bodyHtml:
        greeting(name) +
        message('We are writing to inform you that the investigation related to your report has been completed and the case has been resolved.') +
        detailTable([
          { label: 'Case Reference', value: caseNumber },
          { label: 'Outcome', value: outcome || 'Resolved' },
        ]) +
        message('For your privacy, full investigation details are not included in this email. Please sign in to view any available updates.'),
      ctaText: 'View Case',
      ctaUrl: `${appUrl()}/dashboard/reporter/my-reports`,
    }),
  }),

  case_assignment: ({ name, caseNumber, assignedBy }) => ({
    subject: `New Case Assigned — ${caseNumber}`,
    html: baseLayout({
      preheader: `A new case ${caseNumber} has been assigned to you.`,
      heading: 'New Case Assignment',
      reference: caseNumber,
      bodyHtml:
        greeting(name) +
        message(`A new confidential case has been assigned to you${assignedBy ? ` by ${escapeHtml(assignedBy)}` : ''}. Please review the case details and begin your investigation.`) +
        detailTable([{ label: 'Case Reference', value: caseNumber }, { label: 'Assigned To', value: 'You' }]),
      ctaText: 'Open Case Workspace',
      ctaUrl: `${appUrl()}/dashboard/counsellor/cases`,
    }),
  }),

  case_reassignment: ({ name, caseNumber, assignedBy }) => ({
    subject: `Case Reassigned — ${caseNumber}`,
    html: baseLayout({
      preheader: `Case ${caseNumber} has been reassigned to you.`,
      heading: 'Case Reassignment',
      reference: caseNumber,
      bodyHtml:
        greeting(name) +
        message(`Case ${escapeHtml(caseNumber)} has been reassigned to you${assignedBy ? ` by ${escapeHtml(assignedBy)}` : ''}. Please review the case history and continue the investigation.`),
      ctaText: 'Open Case Workspace',
      ctaUrl: `${appUrl()}/dashboard/counsellor/cases`,
    }),
  }),

  new_message: ({ name, caseNumber }) => ({
    subject: `New Secure Message — ${caseNumber}`,
    html: baseLayout({
      preheader: `You have a new secure message regarding case ${caseNumber}.`,
      heading: 'New Secure Message',
      reference: caseNumber,
      bodyHtml:
        greeting(name) +
        message('You have received a new secure message regarding a case. Message content is confidential and can only be viewed after signing in.'),
      ctaText: 'Read Message',
      ctaUrl: `${appUrl()}/dashboard/counsellor/cases`,
    }),
  }),

  additional_info_received: ({ name, caseNumber }) => ({
    subject: `Additional Information Received — ${caseNumber}`,
    html: baseLayout({
      preheader: `New information was received for case ${caseNumber}.`,
      heading: 'Additional Information Received',
      reference: caseNumber,
      bodyHtml:
        greeting(name) +
        message('The reporter has responded to your request for additional information. Please review the update in the case workspace.'),
      ctaText: 'Review Case',
      ctaUrl: `${appUrl()}/dashboard/counsellor/cases`,
    }),
  }),

  investigation_deadline_reminder: ({ name, caseNumber, dueDate }) => ({
    subject: `Investigation Deadline Reminder — ${caseNumber}`,
    html: baseLayout({
      preheader: `A deadline reminder for case ${caseNumber}.`,
      heading: 'Investigation Deadline Reminder',
      reference: caseNumber,
      bodyHtml:
        greeting(name) +
        message('This is a reminder that an investigation deadline is approaching or has passed for a case assigned to you.') +
        detailTable([{ label: 'Case Reference', value: caseNumber }, { label: 'Deadline', value: dueDate ? new Date(dueDate).toDateString() : '—' }]),
      ctaText: 'Open Case Workspace',
      ctaUrl: `${appUrl()}/dashboard/counsellor/cases`,
    }),
  }),

  case_escalation: ({ name, caseNumber, priority }) => ({
    subject: `Case Escalated — ${caseNumber}`,
    html: baseLayout({
      preheader: `Case ${caseNumber} has been escalated.`,
      heading: 'Case Escalated',
      reference: caseNumber,
      bodyHtml:
        greeting(name) +
        message('A case has been escalated and requires prompt attention.') +
        detailTable([{ label: 'Case Reference', value: caseNumber }, { label: 'Priority', value: priority ? String(priority).toUpperCase() : 'HIGH' }]),
      ctaText: 'Review Case',
      ctaUrl: `${appUrl()}/dashboard/coordinator/coordination`,
    }),
  }),

  new_incident_report: ({ caseNumber, reportNumber, category }) => ({
    subject: `New Incident Report — ${reportNumber || caseNumber}`,
    html: baseLayout({
      preheader: `A new incident report ${reportNumber || caseNumber} requires triage.`,
      heading: 'New Incident Report',
      reference: reportNumber || caseNumber,
      bodyHtml:
        greeting('Counselling Administrator') +
        message('A new incident report has been submitted and is awaiting triage and assignment. Reporter identity is withheld from this notification where applicable.') +
        detailTable([
          { label: 'Report Reference', value: reportNumber || '—' },
          { label: 'Category', value: category || '—' },
        ]),
      ctaText: 'Open Coordination Queue',
      ctaUrl: `${appUrl()}/dashboard/coordinator/coordination`,
    }),
  }),

  case_awaiting_review: ({ caseNumber }) => ({
    subject: `Case Awaiting Management Review — ${caseNumber}`,
    html: baseLayout({
      preheader: `Case ${caseNumber} is awaiting management review.`,
      heading: 'Case Awaiting Management Review',
      reference: caseNumber,
      bodyHtml:
        greeting('Counselling Administrator') +
        message('A case has been marked as resolved and is awaiting management review before closure.'),
      ctaText: 'Review Case',
      ctaUrl: `${appUrl()}/dashboard/coordinator/coordination`,
    }),
  }),

  case_closure: ({ caseNumber }) => ({
    subject: `Case Closed — ${caseNumber}`,
    html: baseLayout({
      preheader: `Case ${caseNumber} has been closed.`,
      heading: 'Case Closure Notification',
      reference: caseNumber,
      bodyHtml:
        greeting('Counselling Administrator') +
        message('A case has been closed. Final report documentation is available in the case record for authorized review.'),
      ctaText: 'View Case',
      ctaUrl: `${appUrl()}/dashboard/coordinator/coordination`,
    }),
  }),

  pending_action_reminder: ({ caseNumber, reason }) => ({
    subject: `Pending Action Reminder — ${caseNumber}`,
    html: baseLayout({
      preheader: `A pending action requires attention for case ${caseNumber}.`,
      heading: 'Pending Action Reminder',
      reference: caseNumber,
      bodyHtml:
        greeting('Counselling Administrator') +
        message(`A case has a pending action that requires attention${reason ? `: ${escapeHtml(reason)}` : '.'}`),
      ctaText: 'Open Coordination Queue',
      ctaUrl: `${appUrl()}/dashboard/coordinator/coordination`,
    }),
  }),
};

const renderEmail = (type, vars = {}) => {
  const renderer = templates[type];
  if (!renderer) {
    throw new Error(`Unknown email template type: ${type}`);
  }
  return renderer(vars);
};

module.exports = {
  renderEmail,
  templates,
};
