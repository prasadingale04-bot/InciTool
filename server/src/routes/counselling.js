const express = require('express');
const router = express.Router();
const path = require('path');
const crypto = require('crypto');
const fs = require('fs');
const multer = require('multer');
const authenticate = require('../middleware/auth');
const { authorizeRole } = require('../middleware/authorization');
const c = require('../controllers/counsellingController');

// Profile photo uploads → uploads/profiles (images only, 5MB)
const PROFILES_DIR = path.join(__dirname, '../../uploads/profiles');
fs.mkdirSync(PROFILES_DIR, { recursive: true });
const photoUpload = multer({
  storage: multer.diskStorage({
    destination: (req, file, cb) => cb(null, PROFILES_DIR),
    filename: (req, file, cb) => {
      cb(null, `team-${crypto.randomBytes(12).toString('hex')}${path.extname(file.originalname).toLowerCase()}`);
    },
  }),
  limits: { fileSize: 5 * 1024 * 1024 },
  fileFilter: (req, file, cb) => {
    const ok = ['.jpg', '.jpeg', '.png', '.webp'].includes(path.extname(file.originalname).toLowerCase());
    cb(ok ? null : new Error('Only JPG, PNG or WebP images are allowed'), ok);
  },
});

// ---- Employee (reporter) ----
router.post('/requests', authenticate, authorizeRole('reporter'), c.createRequest);
router.get('/my-appointments', authenticate, authorizeRole('reporter'), c.getMyAppointments);
router.post('/my-appointments/:id/cancel', authenticate, authorizeRole('reporter'), c.cancelAppointment);
router.post('/my-appointments/:id/follow-up', authenticate, authorizeRole('reporter'), c.requestFollowUp);
router.get('/appointments/:appointmentId/messages', authenticate, c.getMessages);
router.post('/appointments/:appointmentId/messages', authenticate, c.sendMessage);
router.get('/appointments/:id', authenticate, c.getAppointment);

// ---- Counsellor ----
router.get('/counsellor/appointments', authenticate, authorizeRole('counsellor'), c.getCounsellorAppointments);
router.post('/counsellor/appointments/:appointmentId/session', authenticate, authorizeRole('counsellor'), c.createSession);
router.post('/counsellor/appointments/:id/:action', authenticate, authorizeRole('counsellor', 'coordinator'), c.updateAppointmentStatus);
router.get('/counsellor/availability', authenticate, authorizeRole('counsellor', 'coordinator'), c.getAvailability);
router.put('/counsellor/availability', authenticate, authorizeRole('counsellor'), c.updateAvailability);
router.get('/counsellor/sessions', authenticate, authorizeRole('counsellor', 'reporter'), c.listSessions);
router.get('/counsellor/sessions/:id', authenticate, c.getSession);
router.put('/counsellor/sessions/:id', authenticate, authorizeRole('counsellor'), c.updateSession);

// ---- Counselling Team profiles ----
router.get('/team', authenticate.optionalAuth, c.listTeam);
router.get('/team-photo/:filename', c.getTeamPhoto);
router.get('/team/me', authenticate, authorizeRole('coordinator'), c.getMyTeamProfile);
router.get('/team/manage', authenticate, authorizeRole('coordinator'), c.listTeamForManagement);
router.put('/team/me', authenticate, authorizeRole('coordinator'), c.updateMyTeamProfile);
router.put('/team/:userId', authenticate, authorizeRole('coordinator'), c.updateTeamProfile);
router.post('/team', authenticate, authorizeRole('coordinator'), c.createTeamMember);
router.delete('/team/:userId/profile', authenticate, authorizeRole('coordinator'), c.deleteTeamProfile);
router.post('/team/me/photo', authenticate, authorizeRole('coordinator'), photoUpload.single('photo'), (req, res, next) => {
  req.params.userId = req.user._id;
  next();
}, c.uploadTeamPhoto);
router.post('/team/:userId/photo', authenticate, photoUpload.single('photo'), c.uploadTeamPhoto);

// ---- Shared / coordinator ----
router.get('/counsellors', authenticate, c.getCounsellors);
router.get('/coordinator/appointments', authenticate, authorizeRole('coordinator'), c.getCoordinatorAppointments);
router.get('/coordinator/analytics', authenticate, authorizeRole('coordinator'), c.getAnalytics);

module.exports = router;
