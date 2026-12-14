// Thin compatibility wrapper — all email delivery now goes through
// services/emailService.js (Resend SMTP + templates + logging + preferences).
const { sendEmail } = require('../services/emailService');

module.exports = {
  sendEmail,
};
