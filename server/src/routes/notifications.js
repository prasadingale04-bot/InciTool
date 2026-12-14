const express = require('express');
const router = express.Router();
const authenticate = require('../middleware/auth');
const Notification = require('../models/Notification');
const { markAsRead, markAllAsRead } = require('../controllers/notificationController');

const TYPE_MAP = {
  new_report: 'report_submitted',
  case_assigned: 'case_assigned',
  case_reassigned: 'case_assigned',
  status_changed: 'case_status',
  investigation_update: 'case_status',
  request_information: 'case_status',
  case_closed: 'case_status',
  new_message: 'new_message',
  system_event: 'system',
};

const serializeNotification = (n) => ({
  id: n._id?.toString(),
  userId: n.userId?.toString?.() || n.userId,
  type: TYPE_MAP[n.type] || n.type,
  rawType: n.type,
  title: n.title,
  body: n.message,
  message: n.message,
  caseId: n.relatedCaseId ? n.relatedCaseId.toString() : null,
  reportId: n.relatedReportId ? n.relatedReportId.toString() : null,
  read: !!n.isRead,
  isRead: !!n.isRead,
  at: n.createdAt,
  createdAt: n.createdAt,
});

router.get('/', authenticate, async (req, res, next) => {
  try {
    const { unreadOnly, type } = req.query;
    const query = { userId: req.user._id };
    if (unreadOnly === 'true') query.isRead = false;

    let notifications = await Notification.find(query)
      .sort({ createdAt: -1 })
      .limit(100)
      .lean();

    const serialized = notifications.map(serializeNotification);
    const filtered = type && type !== 'all'
      ? serialized.filter((n) => n.type === type || n.rawType === type)
      : serialized;

    const unreadCount = serialized.filter((n) => !n.read).length;
    res.json({ success: true, data: { notifications: filtered, unreadCount } });
  } catch (error) {
    next(error);
  }
});

// Frontend uses POST for read actions
router.post('/read-all', authenticate, markAllAsRead);
router.post('/:id/read', authenticate, markAsRead);
router.patch('/:id/read', authenticate, markAsRead);
router.post('/mark-all-read', authenticate, markAllAsRead);

module.exports = router;
