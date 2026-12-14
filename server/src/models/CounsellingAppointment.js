const mongoose = require('mongoose');

// Unified counselling request + appointment.
// Status workflow: pending → accepted/rejected → rescheduled → confirmed → completed | cancelled
const appointmentSchema = new mongoose.Schema({
  appointmentId: {
    type: String,
    unique: true,
    required: true,
  },
  requesterId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true,
  },
  counsellorId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    default: null,
  },
  preferredCounsellorId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    default: null,
  },
  category: {
    type: String,
    required: true,
    enum: [
      'workplace_stress',
      'work_life_balance',
      'interpersonal_conflict',
      'manager_concerns',
      'bullying_harassment',
      'career_concerns',
      'emotional_wellbeing',
      'personal_concerns',
      'other',
    ],
  },
  description: {
    type: String,
    default: '',
  },
  preferredDate: {
    type: Date,
    required: true,
  },
  preferredTime: {
    type: String,
    required: true, // "HH:mm"
  },
  mode: {
    type: String,
    enum: ['in_person', 'video', 'audio', 'chat'],
    default: 'in_person',
  },
  status: {
    type: String,
    enum: ['pending', 'accepted', 'rejected', 'rescheduled', 'confirmed', 'completed', 'cancelled'],
    default: 'pending',
  },
  scheduledDate: {
    type: Date,
    default: null,
  },
  scheduledTime: {
    type: String,
    default: null, // "HH:mm" 24h
  },
  durationMinutes: {
    type: Number,
    default: 60,
  },
  rejectReason: {
    type: String,
    default: null,
  },
  history: [{
    action: { type: String, required: true },
    actorId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', default: null },
    note: { type: String, default: '' },
    at: { type: Date, default: Date.now },
  }],
  followUpRequired: {
    type: Boolean,
    default: false,
  },
  nextAppointmentDate: {
    type: Date,
    default: null,
  },
  confidentialityAck: {
    type: Boolean,
    default: false,
  },
}, {
  timestamps: true,
});

appointmentSchema.index({ requesterId: 1 });
appointmentSchema.index({ counsellorId: 1, scheduledDate: 1 });
appointmentSchema.index({ status: 1 });

const CounsellingAppointment = mongoose.model('CounsellingAppointment', appointmentSchema);

module.exports = CounsellingAppointment;
