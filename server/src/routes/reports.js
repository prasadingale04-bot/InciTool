const express = require('express');
const router = express.Router();
const authenticate = require('../middleware/auth');
const { optionalAuth } = require('../middleware/auth');
const {
  createReport,
  getReports,
  getReportById,
  getReportByTrackingId,
} = require('../controllers/reportController');

// POST supports both anonymous (no token) and identified (token) submissions
router.post('/', optionalAuth, createReport);
router.get('/', authenticate, getReports);
router.get('/tracking/:trackingId', getReportByTrackingId);
router.get('/:id', authenticate, getReportById);

module.exports = router;
