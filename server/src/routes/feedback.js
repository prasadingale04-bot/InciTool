const express = require('express');
const router = express.Router();
const authenticate = require('../middleware/auth');
const { authorizeRole } = require('../middleware/authorization');
const f = require('../controllers/feedbackController');

// ---- Employee (reporter) ----
router.post('/', authenticate, authorizeRole('reporter'), f.createFeedback);
router.get('/my', authenticate, authorizeRole('reporter'), f.getMyFeedback);
router.get('/my/:id', authenticate, authorizeRole('reporter'), f.getMyFeedbackDetail);
// Anonymous tracking — token acts as the secret, no login required
router.get('/track/:token', f.trackFeedback);

// ---- Admin (Counselling Administrator / coordinator) ----
router.get('/admin/all', authenticate, authorizeRole('coordinator'), f.getAdminFeedback);
router.get('/admin/analytics', authenticate, authorizeRole('coordinator'), f.getAdminAnalytics);
router.get('/admin/:id', authenticate, authorizeRole('coordinator'), f.getAdminFeedbackDetail);
router.patch('/admin/:id', authenticate, authorizeRole('coordinator'), f.updateAdminFeedback);
router.delete('/admin/:id', authenticate, authorizeRole('coordinator'), f.deleteAdminFeedback);

module.exports = router;
