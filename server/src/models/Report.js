const mongoose = require('mongoose');

const reportSchema = new mongoose.Schema({
  reportNumber: {
    type: String,
    unique: true,
    required: true,
  },
  title: {
    type: String,
    required: [true, 'Title is required'],
    trim: true,
  },
  description: {
    type: String,
    required: [true, 'Description is required'],
  },
  category: {
    type: String,
    required: [true, 'Category is required'],
    enum: ['harassment', 'discrimination', 'violence', 'theft', 'misconduct', 'other'],
  },
  incidentDate: {
    type: Date,
    required: [true, 'Incident date is required'],
  },
  location: {
    type: String,
    trim: true,
  },
  personsInvolved: {
    type: String,
    trim: true,
  },
  anonymous: {
    type: Boolean,
    default: false,
  },
  reporterId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
  },
  anonymousTrackingId: {
    type: String,
    unique: true,
    sparse: true,
  },
  status: {
    type: String,
    enum: ['submitted', 'under_review', 'active', 'assigned', 'investigation_in_progress', 'awaiting_information', 'resolved', 'closed', 'archived'],
    default: 'submitted',
  },
  priority: {
    type: String,
    enum: ['low', 'medium', 'high', 'critical'],
    default: 'medium',
  },
  severity: {
    type: String,
    enum: ['low', 'medium', 'high', 'critical'],
    default: 'medium',
  },
  reporterName: {
    type: String,
    default: null,
  },
  reporterDepartment: {
    type: String,
    default: null,
  },
  reporterEmployeeId: {
    type: String,
    default: null,
  },
  attachments: [{
    type: mongoose.Schema.Types.Mixed,
  }],
  caseId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Case',
    default: null,
  },
}, {
  timestamps: true,
});

// Indexes
reportSchema.index({ reporterId: 1 });
reportSchema.index({ status: 1 });

const Report = mongoose.model('Report', reportSchema);

module.exports = Report;
