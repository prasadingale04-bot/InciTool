const mongoose = require('mongoose');

// Counsellor working availability — working weekdays, bookable time slots,
// blackout dates, and default session duration.
const availabilitySchema = new mongoose.Schema({
  counsellorId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true,
    unique: true,
  },
  workingDays: {
    type: [Number], // 0=Sunday … 6=Saturday
    default: [1, 2, 3, 4, 5],
  },
  timeSlots: [{
    start: { type: String, required: true }, // "HH:mm"
    end: { type: String, required: true },
  }],
  unavailableDates: [{
    type: Date,
  }],
  defaultDurationMinutes: {
    type: Number,
    default: 60,
    min: 15,
    max: 480,
  },
}, {
  timestamps: true,
});

const CounsellorAvailability = mongoose.model('CounsellorAvailability', availabilitySchema);

module.exports = CounsellorAvailability;
