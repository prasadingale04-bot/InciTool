const express = require('express');
const router = express.Router();
const authenticate = require('../middleware/auth');
const { sendMessage, getMessages, markAsRead } = require('../controllers/messageController');

router.post('/:caseId', authenticate, sendMessage);
router.get('/:caseId', authenticate, getMessages);
router.patch('/:id/read', authenticate, markAsRead);

module.exports = router;
