const express = require('express');
const router = express.Router();
const authenticate = require('../middleware/auth');
const multer = require('multer');
const path = require('path');
const crypto = require('crypto');
const Attachment = require('../models/Attachment');
const AuditLog = require('../models/AuditLog');

// Configure multer for file uploads
const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    cb(null, 'uploads/');
  },
  filename: (req, file, cb) => {
    const uniqueSuffix = crypto.randomBytes(16).toString('hex');
    cb(null, uniqueSuffix + path.extname(file.originalname));
  },
});

const upload = multer({
  storage,
  limits: {
    fileSize: parseInt(process.env.MAX_FILE_SIZE) || 5 * 1024 * 1024, // 5MB default
  },
  fileFilter: (req, file, cb) => {
    const allowedTypes = (process.env.ALLOWED_FILE_TYPES || '.pdf,.doc,.docx,.jpg,.jpeg,.png').split(',');
    const ext = path.extname(file.originalname).toLowerCase();
    
    if (allowedTypes.includes(ext)) {
      cb(null, true);
    } else {
      cb(new Error('Invalid file type'));
    }
  },
});

router.post('/', authenticate, upload.single('file'), async (req, res, next) => {
  try {
    if (!req.file) {
      return res.status(400).json({
        success: false,
        message: 'No file uploaded',
        errorCode: 'NO_FILE',
      });
    }

    const { caseId, reportId } = req.body;

    if (!caseId && !reportId) {
      return res.status(400).json({
        success: false,
        message: 'Case ID or Report ID is required',
        errorCode: 'MISSING_REFERENCE',
      });
    }

    const attachment = await Attachment.create({
      caseId: caseId || null,
      reportId: reportId || null,
      uploadedBy: req.user._id,
      originalName: req.file.originalname,
      storedName: req.file.filename,
      mimeType: req.file.mimetype,
      size: req.file.size,
      storagePath: req.file.path,
    });

    // Audit log
    await AuditLog.create({
      actorId: req.user._id,
      action: 'attachment_uploaded',
      resourceType: 'attachment',
      resourceId: attachment._id,
      ipAddress: req.ip,
      userAgent: req.get('user-agent'),
      metadata: { originalName: req.file.originalname, size: req.file.size },
    });

    res.status(201).json({
      success: true,
      message: 'File uploaded successfully',
      data: { attachment },
    });
  } catch (error) {
    next(error);
  }
});

router.get('/:id', authenticate, async (req, res, next) => {
  try {
    const attachment = await Attachment.findById(req.params.id);

    if (!attachment) {
      return res.status(404).json({
        success: false,
        message: 'Attachment not found',
        errorCode: 'ATTACHMENT_NOT_FOUND',
      });
    }

    // Authorization check would go here based on case/report access

    // Audit log
    await AuditLog.create({
      actorId: req.user._id,
      action: 'attachment_downloaded',
      resourceType: 'attachment',
      resourceId: attachment._id,
      ipAddress: req.ip,
      userAgent: req.get('user-agent'),
    });

    res.sendFile(path.resolve(attachment.storagePath));
  } catch (error) {
    next(error);
  }
});

module.exports = router;
