const mongoose = require('mongoose');

const auditLogSchema = new mongoose.Schema({
  actorId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    default: null,
  },
  action: {
    type: String,
    required: true,
    enum: [
      'login',
      'logout',
      'failed_login',
      '2fa_enabled',
      '2fa_disabled',
      '2fa_verified',
      'password_changed',
      'password_reset',
      'report_created',
      'report_viewed',
      'case_created',
      'case_activated',
      'case_assigned',
      'case_reassigned',
      'status_changed',
      'note_created',
      'note_updated',
      'message_sent',
      'attachment_uploaded',
      'attachment_downloaded',
      'case_closed',
      'case_archived',
      'case_deleted',
      'report_deleted',
      'user_created',
      'user_deleted',
      'case_report_created',
      'case_report_updated',
      'case_report_submitted',
      'case_report_deleted',
      'counselling_request_created',
      'counselling_record_viewed',
      'counselling_appointment_cancelled',
      'counselling_session_created',
      'counselling_session_viewed',
      'counselling_session_updated',
      'counselling_message_sent',
      'counselling_accept',
      'counselling_reject',
      'counselling_confirm',
      'counselling_reschedule',
      'counselling_assign',
      'counselling_complete',
      'feedback_submitted',
      'feedback_viewed',
      'feedback_updated',
      'feedback_responded',
      'feedback_deleted',
      'document_uploaded',
      'document_downloaded',
      'document_updated',
      'document_deleted',
      'document_restored',
      'document_version_added',
      'document_permanently_deleted',
      'folder_created',
      'folder_updated',
      'folder_deleted',
      'note_created',
      'note_viewed',
      'note_updated',
      'note_deleted',
      'permission_changed',
    ],
  },
  resourceType: {
    type: String,
    required: true,
    enum: ['user', 'report', 'case', 'message', 'notification', 'attachment', 'audit_log', 'counselling', 'feedback', 'document', 'document_folder', 'note'],
  },
  resourceId: {
    type: mongoose.Schema.Types.ObjectId,
    required: false,
  },
  metadata: {
    type: mongoose.Schema.Types.Mixed,
    default: {},
  },
  ipAddress: {
    type: String,
    default: null,
  },
  userAgent: {
    type: String,
    default: null,
  },
  timestamp: {
    type: Date,
    default: Date.now,
  },
  success: {
    type: Boolean,
    default: true,
  },
  errorMessage: {
    type: String,
    default: null,
  },
});

// Indexes
auditLogSchema.index({ actorId: 1 });
auditLogSchema.index({ action: 1 });
auditLogSchema.index({ resourceType: 1, resourceId: 1 });
auditLogSchema.index({ timestamp: -1 });

const AuditLog = mongoose.model('AuditLog', auditLogSchema);

module.exports = AuditLog;
