const mongoose = require('mongoose');

// Private one-to-one messages between an employee and their assigned counsellor.
// Separate from incident Case messages — counselling records never mix with
// incident investigation records.
const counsellingMessageSchema = new mongoose.Schema({
  appointmentId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'CounsellingAppointment',
    required: true,
  },
  senderId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true,
  },
  receiverId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true,
  },
  content: {
    type: String,
    required: [true, 'Message content is required'],
  },
  attachment: {
    type: mongoose.Schema.Types.Mixed,
    default: null,
  },
  readAt: {
    type: Date,
    default: null,
  },
  isDeleted: {
    type: Boolean,
    default: false,
  },
}, {
  timestamps: true,
});

counsellingMessageSchema.index({ appointmentId: 1, createdAt: 1 });
counsellingMessageSchema.index({ senderId: 1 });
counsellingMessageSchema.index({ receiverId: 1 });

const CounsellingMessage = mongoose.model('CounsellingMessage', counsellingMessageSchema);

module.exports = CounsellingMessage;
