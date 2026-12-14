const mongoose = require('mongoose');
const { encryptText, decryptText } = require('../utils/crypto');

// Confidential session record — created by the counsellor after a completed
// appointment. Sensitive narrative fields are encrypted at rest.
const ENCRYPTED_FIELDS = ['discussionSummary', 'supportProvided', 'suggestedActions', 'privateNotes'];

const sessionRecordSchema = new mongoose.Schema({
  sessionId: {
    type: String,
    unique: true,
    required: true,
  },
  appointmentId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'CounsellingAppointment',
    required: true,
  },
  employeeId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true,
  },
  counsellorId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true,
  },
  sessionDate: {
    type: Date,
    required: true,
  },
  durationMinutes: {
    type: Number,
    default: 60,
  },
  category: {
    type: String,
    required: true,
  },
  discussionSummary: {
    type: String,
    default: '',
  },
  supportProvided: {
    type: String,
    default: '',
  },
  suggestedActions: {
    type: String,
    default: '',
  },
  followUpRequired: {
    type: Boolean,
    default: false,
  },
  nextAppointmentDate: {
    type: Date,
    default: null,
  },
  status: {
    type: String,
    enum: ['draft', 'finalized'],
    default: 'draft',
  },
  privateNotes: {
    type: String,
    default: '',
  },
  createdBy: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true,
  },
}, {
  timestamps: true,
});

// Encrypt sensitive narrative fields before save
sessionRecordSchema.pre('save', function (next) {
  for (const field of ENCRYPTED_FIELDS) {
    const val = this[field];
    if (typeof val === 'string' && val && !val.startsWith('enc:')) {
      this[field] = encryptText(val);
    }
  }
  next();
});

// Decrypt on read
sessionRecordSchema.methods.toJSON = function () {
  const obj = this.toObject ? this.toObject() : { ...this };
  for (const field of ENCRYPTED_FIELDS) {
    if (typeof obj[field] === 'string' && obj[field].startsWith('enc:')) {
      obj[field] = decryptText(obj[field]);
    }
  }
  return obj;
};

sessionRecordSchema.statics.decryptDoc = function (doc) {
  if (!doc) return doc;
  const obj = doc.toObject ? doc.toObject() : { ...doc };
  for (const field of ENCRYPTED_FIELDS) {
    if (typeof obj[field] === 'string' && obj[field].startsWith('enc:')) {
      obj[field] = decryptText(obj[field]);
    }
  }
  return obj;
};

sessionRecordSchema.index({ appointmentId: 1 });
sessionRecordSchema.index({ counsellorId: 1 });
sessionRecordSchema.index({ employeeId: 1 });

const SessionRecord = mongoose.model('SessionRecord', sessionRecordSchema);

module.exports = SessionRecord;
