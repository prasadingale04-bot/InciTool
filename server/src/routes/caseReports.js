const express = require('express');
const router = express.Router({ mergeParams: true });
const authenticate = require('../middleware/auth');
const { authorizeRole } = require('../middleware/authorization');
const {
  listReports,
  createReport,
  getReport,
  updateReport,
  submitReport,
  getPdfData,
  deleteReport,
} = require('../controllers/caseReportController');

// Mounted at /api/cases/:caseId/reports
router.get('/', authenticate, authorizeRole('counsellor', 'coordinator'), listReports);
router.post('/', authenticate, authorizeRole('counsellor', 'coordinator'), createReport);
router.get('/:reportId/pdf', authenticate, authorizeRole('counsellor', 'coordinator'), getPdfData);
router.get('/:reportId', authenticate, authorizeRole('counsellor', 'coordinator'), getReport);
router.put('/:reportId', authenticate, authorizeRole('counsellor', 'coordinator'), updateReport);
router.post('/:reportId/submit', authenticate, authorizeRole('counsellor', 'coordinator'), submitReport);
router.delete('/:reportId', authenticate, authorizeRole('counsellor', 'coordinator'), deleteReport);

module.exports = router;
