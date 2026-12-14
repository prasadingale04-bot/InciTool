const express = require('express');
const router = express.Router();
const authenticate = require('../middleware/auth');
const { authorizeRole } = require('../middleware/authorization');
const {
  getCounsellors,
  createCounsellor,
  deleteCounsellor,
  getReporters,
  getReporterReports,
  deleteReporter,
  getAnalytics,
  getCaseReports,
  getAuditLog,
} = require('../controllers/coordinatorController');

router.use(authenticate, authorizeRole('coordinator'));

router.get('/counsellors', getCounsellors);
router.post('/counsellors', createCounsellor);
router.delete('/counsellors/:id', deleteCounsellor);

router.get('/reporters', getReporters);
router.get('/reporters/:id/reports', getReporterReports);
router.delete('/reporters/:id', deleteReporter);

router.get('/analytics', getAnalytics);
router.get('/case-reports', getCaseReports);
router.get('/audit-log', getAuditLog);

module.exports = router;
