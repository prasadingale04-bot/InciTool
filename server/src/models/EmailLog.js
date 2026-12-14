const mongoose = require('mongoose');

// Delivery log for outbound notification emails.
// IMPORTANT: never store email body content or case details here —
// only metadata needed for delivery tracking and deduplication.
const emailLogSchema = new mongoose.Schema({
  to: {
    type: String,
    required: true,
    lowercase: true,
    trim: true,
  },
  userId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    default: null,
  },
  type: {
    type: String,
    required: true,
  },
  caseId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Case',
    default: null,
  },
  reportId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Report',
    default: null,
  },
  subject: {
    type: String,
    default: null,
  },
  status: {
    type: String,
    enum: ['sent', 'failed', 'skipped'],
    default: 'sent',
  },
  error: {
    type: String,
    default: null,
  },
  dedupKey: {
    type: String,
    default: null,
  },
}, {
  timestamps: { createdAt: true, updatedAt: false },
});

emailLogSchema.index({ to: 1, type: 1, createdAt: -1 });
emailLogSchema.index({ dedupKey: 1 });
emailLogSchema.index({ caseId: 1 });

const EmailLog = mongoose.model('EmailLog', emailLogSchema);

module.exports = EmailLog;
