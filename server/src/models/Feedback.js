const mongoose = require('mongoose');
const crypto = require('crypto');

// Employee feedback — opinions/suggestions only. Separate from incident
// reports and counselling. Anonymous submissions hide submitterId from all
// admin-facing serializers; a trackingToken lets the employee check status.
const feedbackSchema = new mongoose.Schema({
  feedbackId: {
    type: String,
    unique: true,
    required: true,
  },
  title: {
    type: String,
    required: true,
    trim: true,
    maxlength: 200,
  },
  category: {
    type: String,
    required: true,
    enum: [
      'workplace_environment', 'management_leadership', 'employee_experience',
      'work_culture', 'team_collaboration', 'communication', 'hr_policies',
      'training_development', 'facilities_infrastructure', 'employee_benefits',
      'work_life_balance', 'process_improvement', 'other',
    ],
  },
  description: {
    type: String,
    required: true,
    maxlength: 5000,
  },
  department: {
    type: String,
    default: '',
    trim: true,
  },
  relatedArea: {
    type: String,
    default: '',
    trim: true,
  },
  submissionType: {
    type: String,
    enum: ['identified', 'anonymous'],
    default: 'identified',
  },
  // Stored for ownership/audit, but NEVER serialized to admin endpoints for
  // anonymous submissions.
  submitterId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    default: null,
  },
  // Secret token the employee uses to track anonymous feedback status
  trackingToken: {
    type: String,
    unique: true,
    sparse: true,
  },
  status: {
    type: String,
    enum: ['received', 'under_review', 'action_required', 'action_taken', 'completed'],
    default: 'received',
  },
  attachments: {
    type: [{ name: String, size: Number, mimeType: String }],
    default: [],
  },
  // Employee-visible management responses
  responses: {
    type: [{
      message: { type: String, required: true },
      actionTaken: { type: String, default: '' },
      respondedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
      respondedAt: { type: Date, default: Date.now },
    }],
    default: [],
  },
  // Admin-only internal remarks — never exposed to employees
  internalRemarks: {
    type: [{
      remark: { type: String, required: true },
      authorId: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
      createdAt: { type: Date, default: Date.now },
    }],
    default: [],
  },
  history: {
    type: [{
      action: String,
      actorId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', default: null },
      note: { type: String, default: '' },
      at: { type: Date, default: Date.now },
    }],
    default: [],
  },
}, {
  timestamps: true,
});

feedbackSchema.index({ submitterId: 1 });
feedbackSchema.index({ status: 1 });
feedbackSchema.index({ category: 1 });
feedbackSchema.index({ createdAt: -1 });

const Feedback = mongoose.model('Feedback', feedbackSchema);

module.exports = Feedback;
