const express = require('express');
const router = express.Router();
const authenticate = require('../middleware/auth');
const {
  getNotificationPreferences,
  updateNotificationPreferences,
} = require('../controllers/userController');

router.get('/notification-preferences', authenticate, getNotificationPreferences);
router.put('/notification-preferences', authenticate, updateNotificationPreferences);

module.exports = router;
