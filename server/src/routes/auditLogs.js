const express = require('express');
const router = express.Router();
const authenticate = require('../middleware/auth');
const { authorizeRole } = require('../middleware/authorization');
const AuditLog = require('../models/AuditLog');

router.get('/', authenticate, authorizeRole('coordinator'), async (req, res, next) => {
  try {
    const { action, resourceType, page = 1, limit = 50 } = req.query;

    let query = {};

    if (action) query.action = action;
    if (resourceType) query.resourceType = resourceType;

    const auditLogs = await AuditLog.find(query)
      .populate('actorId', 'name email')
      .sort({ timestamp: -1 })
      .skip((page - 1) * limit)
      .limit(parseInt(limit));

    const total = await AuditLog.countDocuments(query);

    res.json({
      success: true,
      data: {
        auditLogs,
        pagination: {
          page: parseInt(page),
          limit: parseInt(limit),
          total,
          pages: Math.ceil(total / limit),
        },
      },
    });
  } catch (error) {
    next(error);
  }
});

module.exports = router;
