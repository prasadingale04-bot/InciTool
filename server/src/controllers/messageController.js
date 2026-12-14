const Message = require('../models/Message');
const Case = require('../models/Case');
const Report = require('../models/Report');
const User = require('../models/User');
const AuditLog = require('../models/AuditLog');
const Notification = require('../models/Notification');
const emailService = require('../services/emailService');

const sendMessage = async (req, res, next) => {
  try {
    const { caseId } = req.params;
    const { content, receiverId } = req.body;

    if (!content || !receiverId) {
      return res.status(400).json({
        success: false,
        message: 'Content and receiver ID are required',
        errorCode: 'MISSING_FIELDS',
      });
    }

    const caseRecord = await Case.findById(caseId);
    if (!caseRecord) {
      return res.status(404).json({
        success: false,
        message: 'Case not found',
        errorCode: 'CASE_NOT_FOUND',
      });
    }

    // Authorization check
    const user = req.user;
    if (user.role === 'counsellor' && caseRecord.assignedCounsellor?.toString() !== user._id.toString()) {
      return res.status(403).json({
        success: false,
        message: 'Access denied',
        errorCode: 'ACCESS_DENIED',
      });
    }

    // For reporters, check if they own the associated report
    if (user.role === 'reporter') {
      const report = await Report.findById(caseRecord.reportId);
      if (!report || report.reporterId?.toString() !== user._id.toString()) {
        return res.status(403).json({
          success: false,
          message: 'Access denied',
          errorCode: 'ACCESS_DENIED',
        });
      }
    }

    const message = await Message.create({
      caseId,
      senderId: user._id,
      receiverId,
      content,
    });

    // Emit socket event for real-time messaging
    if (global.io) {
      global.io.to(`case-${caseId}`).emit('new-message', {
        message: {
          id: message._id,
          content: message.content,
          senderId: message.senderId,
          receiverId: message.receiverId,
          createdAt: message.createdAt,
        },
      });
    }

    // Create notification for receiver
    await Notification.create({
      userId: receiverId,
      type: 'new_message',
      title: 'New Message',
      message: 'You have received a new message',
      relatedCaseId: caseId,
    });

    // Email notification to the receiver — content is never included.
    // A reporter reply while the case awaits information counts as
    // "additional information received" for the counsellor.
    User.findById(receiverId).lean()
      .then((receiver) => {
        const additionalInfo =
          user.role === 'reporter' && caseRecord.status === 'awaiting_information';
        return emailService.newMessage(caseRecord, receiver, { additionalInfo });
      })
      .catch((e) => console.error('[email] newMessage failed:', e.message));

    // Audit log
    await AuditLog.create({
      actorId: user._id,
      action: 'message_sent',
      resourceType: 'message',
      resourceId: message._id,
      ipAddress: req.ip,
      userAgent: req.get('user-agent'),
      metadata: { caseId, receiverId },
    });

    res.status(201).json({
      success: true,
      message: 'Message sent successfully',
      data: { message },
    });
  } catch (error) {
    next(error);
  }
};

const getMessages = async (req, res, next) => {
  try {
    const { caseId } = req.params;
    const { page = 1, limit = 50 } = req.query;

    const caseRecord = await Case.findById(caseId);
    if (!caseRecord) {
      return res.status(404).json({
        success: false,
        message: 'Case not found',
        errorCode: 'CASE_NOT_FOUND',
      });
    }

    // Authorization check
    const user = req.user;
    if (user.role === 'counsellor' && caseRecord.assignedCounsellor?.toString() !== user._id.toString()) {
      return res.status(403).json({
        success: false,
        message: 'Access denied',
        errorCode: 'ACCESS_DENIED',
      });
    }

    if (user.role === 'reporter') {
      const report = await Report.findById(caseRecord.reportId);
      if (!report || report.reporterId?.toString() !== user._id.toString()) {
        return res.status(403).json({
          success: false,
          message: 'Access denied',
          errorCode: 'ACCESS_DENIED',
        });
      }
    }

    const messages = await Message.find({ caseId, isDeleted: false })
      .populate('senderId', 'name email')
      .populate('receiverId', 'name email')
      .sort({ createdAt: -1 })
      .skip((page - 1) * limit)
      .limit(parseInt(limit));

    const total = await Message.countDocuments({ caseId, isDeleted: false });

    res.json({
      success: true,
      data: {
        messages: messages.reverse(),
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
};

const markAsRead = async (req, res, next) => {
  try {
    const { id } = req.params;

    const message = await Message.findById(id);
    if (!message) {
      return res.status(404).json({
        success: false,
        message: 'Message not found',
        errorCode: 'MESSAGE_NOT_FOUND',
      });
    }

    if (message.receiverId.toString() !== req.user._id.toString()) {
      return res.status(403).json({
        success: false,
        message: 'Access denied',
        errorCode: 'ACCESS_DENIED',
      });
    }

    message.readAt = new Date();
    await message.save();

    res.json({
      success: true,
      message: 'Message marked as read',
      data: { message },
    });
  } catch (error) {
    next(error);
  }
};

module.exports = {
  sendMessage,
  getMessages,
  markAsRead,
};
