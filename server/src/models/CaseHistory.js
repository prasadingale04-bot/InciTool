const mongoose = require('mongoose');

const caseHistorySchema = new mongoose.Schema({
  caseId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Case',
    required: true,
  },
  action: {
    type: String,
    required: true,
    enum: [
      'case_created',
      'case_assigned',
      'case_reassigned',
      'status_changed',
      'priority_changed',
      'note_added',
      'message_sent',
      'attachment_uploaded',
      'case_closed',
      'case_archived',
    ],
  },
  previousValue: {
    type: mongoose.Schema.Types.Mixed,
    default: null,
  },
  newValue: {
    type: mongoose.Schema.Types.Mixed,
    default: null,
  },
  performedBy: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true,
  },
  timestamp: {
    type: Date,
    default: Date.now,
  },
  metadata: {
    type: mongoose.Schema.Types.Mixed,
    default: {},
  },
});

// Indexes
caseHistorySchema.index({ caseId: 1 });
caseHistorySchema.index({ performedBy: 1 });
caseHistorySchema.index({ timestamp: -1 });

const CaseHistory = mongoose.model('CaseHistory', caseHistorySchema);

module.exports = CaseHistory;
