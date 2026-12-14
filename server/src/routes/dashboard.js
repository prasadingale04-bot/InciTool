const express = require('express');
const router = express.Router();
const authenticate = require('../middleware/auth');
const { authorizeRole } = require('../middleware/authorization');
const {
  getReporterSummary,
  getCounsellorSummary,
  getCoordinatorSummary,
  getAnalytics,
} = require('../controllers/dashboardController');

router.get('/reporter', authenticate, authorizeRole('reporter'), getReporterSummary);
router.get('/counsellor', authenticate, authorizeRole('counsellor', 'coordinator'), getCounsellorSummary);
router.get('/coordinator', authenticate, authorizeRole('coordinator'), getCoordinatorSummary);
router.get('/analytics', authenticate, authorizeRole('coordinator'), getAnalytics);

module.exports = router;
