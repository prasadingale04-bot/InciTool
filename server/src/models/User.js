const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');

const userSchema = new mongoose.Schema({
  name: {
    type: String,
    required: [true, 'Name is required'],
    trim: true,
  },
  email: {
    type: String,
    required: [true, 'Email is required'],
    unique: true,
    lowercase: true,
    trim: true,
  },
  passwordHash: {
    type: String,
    required: [true, 'Password is required'],
    select: false,
  },
  role: {
    type: String,
    enum: ['reporter', 'counsellor', 'coordinator'],
    default: 'reporter',
  },
  isEmailVerified: {
    type: Boolean,
    default: false,
  },
  emailVerificationToken: {
    type: String,
    select: false,
  },
  emailVerificationExpires: {
    type: Date,
    select: false,
  },
  twoFactorEnabled: {
    type: Boolean,
    default: false,
  },
  twoFactorSecret: {
    type: String,
    select: false,
  },
  backupCodes: {
    type: [String],
    select: false,
  },
  passwordResetToken: {
    type: String,
    select: false,
  },
  passwordResetExpires: {
    type: Date,
    select: false,
  },
  lastLogin: {
    type: Date,
  },
  isActive: {
    type: Boolean,
    default: true,
  },
  emailPreferences: {
    enabled: { type: Boolean, default: true },
    caseUpdates: { type: Boolean, default: true },
    messages: { type: Boolean, default: true },
    assignments: { type: Boolean, default: true },
    managementAlerts: { type: Boolean, default: true },
  },
  // Professional profile shown on the public "Our Counselling Team" page.
  // Only active users with profile.approved === true are listed.
  profile: {
    department: { type: String, default: '' },
    qualifications: { type: String, default: '' },
    experience: { type: String, default: '' },
    expertise: { type: [String], default: [] },
    languages: { type: [String], default: [] },
    bio: { type: String, default: '' },
    contactEmail: { type: String, default: '' }, // optional official contact
    photo: { type: String, default: '' }, // filename in uploads/profiles
    approved: { type: Boolean, default: false }, // Counselling Administrator approval
  },
}, {
  timestamps: true,
});

// Method to compare password
userSchema.methods.comparePassword = async function(candidatePassword) {
  return await bcrypt.compare(candidatePassword, this.passwordHash);
};

// Method to hash password
userSchema.pre('save', async function(next) {
  if (!this.isModified('passwordHash')) {
    return next();
  }
  
  const salt = await bcrypt.genSalt(10);
  this.passwordHash = await bcrypt.hash(this.passwordHash, salt);
  next();
});

const User = mongoose.model('User', userSchema);

module.exports = User;
