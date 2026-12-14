const mongoose = require('mongoose');

const NOTE_TYPES_CASE = [
  'initial_observation', 'investigation_update', 'interview_notes',
  'evidence_review', 'important_information', 'follow_up', 'other',
];

const SESSION_MODES = ['in_person', 'video_call', 'audio_call', 'chat'];

const revisionSchema = new mongoose.Schema({
  at: { type: Date, default: Date.now },
  actorId: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
  // Snapshot of the note's encrypted content fields (ciphertext is self-contained)
  snapshot: { type: mongoose.Schema.Types.Mixed, default: {} },
});

const noteSchema = new mongoose.Schema({
  type: { type: String, enum: ['case', 'counselling'], required: true, index: true },
  title: { type: String, required: true, trim: true, maxlength: 200 },
  noteDate: { type: Date, default: Date.now },
  status: { type: String, enum: ['draft', 'saved'], default: 'saved', index: true },
  tags: [{ type: String, trim: true, maxlength: 40 }],

  // ---- Case notes ----
  caseId: { type: mongoose.Schema.Types.ObjectId, ref: 'Case', default: null, index: true },
  caseCategory: { type: String, default: '' },
  noteType: { type: String, enum: NOTE_TYPES_CASE, default: 'other' },
  description: { type: String, default: '' },        // encrypted at rest
  keyObservations: { type: String, default: '' },     // encrypted
  importantPoints: { type: String, default: '' },     // encrypted
  furtherActionRequired: { type: String, default: '' }, // encrypted
  attachments: [{ name: String, size: Number, mimeType: String }],

  // ---- Counselling notes (highly confidential) ----
  employeeId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', default: null, index: true },
  appointmentId: { type: mongoose.Schema.Types.ObjectId, ref: 'CounsellingAppointment', default: null, index: true },
  sessionDate: { type: Date, default: null },
  sessionMode: { type: String, enum: SESSION_MODES, default: 'in_person' },
  reasonForCounselling: { type: String, default: '' },   // encrypted
  employeeConcerns: { type: String, default: '' },       // encrypted
  discussionSummary: { type: String, default: '' },      // encrypted
  counsellorObservations: { type: String, default: '' }, // encrypted
  guidanceProvided: { type: String, default: '' },       // encrypted
  followUpRequired: { type: Boolean, default: false },
  nextFollowUpDate: { type: Date, default: null },
  additionalRemarks: { type: String, default: '' },     // encrypted

  createdBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  updatedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
  revisions: [revisionSchema],
}, { timestamps: true });

noteSchema.index({ title: 'text' });
noteSchema.index({ createdAt: -1 });

const Note = mongoose.model('Note', noteSchema);

module.exports = { Note, NOTE_TYPES_CASE, SESSION_MODES };
