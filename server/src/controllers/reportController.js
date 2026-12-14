const crypto = require('crypto');
const Report = require('../models/Report');
const Case = require('../models/Case');
const User = require('../models/User');
const AuditLog = require('../models/AuditLog');
const Notification = require('../models/Notification');
const emailService = require('../services/emailService');
const { ensureCaseForReport, loadBundle, serializeEntry, serializeList } = require('../utils/frontendSerializer');

const generateReportNumber = () => {
  const timestamp = Date.now().toString(36).toUpperCase();
  const random = crypto.randomBytes(3).toString('hex').toUpperCase();
  return `RPT-${timestamp}-${random}`;
};

const generateAnonymousTrackingId = () => {
  return crypto.randomBytes(16).toString('hex').toUpperCase();
};

const createReport = async (req, res, next) => {
  try {
    const {
      title,
      description,
      category,
      incidentDate,
      location,
      personsInvolved,
      anonymous,
      severity,
      employeeId,
      department,
      attachments,
    } = req.body;

    if (!title || !description || !category || !incidentDate) {
      return res.status(400).json({
        success: false,
        message: 'Required fields are missing',
        errorCode: 'MISSING_FIELDS',
      });
    }

    const isAnonymous = !!anonymous;
    const user = req.user || null;
    const reportNumber = generateReportNumber();
    const reporterId = isAnonymous ? null : user?._id || null;
    const anonymousTrackingId = isAnonymous ? generateAnonymousTrackingId() : null;

    // Snapshot reporter identity fields so history survives account deletion
    const reporterName = isAnonymous ? null : user?.name || null;
    const reporterDepartment = isAnonymous ? null : department || null;
    const reporterEmployeeId = isAnonymous ? null : employeeId || null;
    const attachmentMeta = Array.isArray(attachments)
      ? attachments.map((a) => ({
          name: a?.name || 'attachment',
          size: a?.size || 0,
          type: a?.type || '',
        }))
      : [];

    // anonymousTrackingId must be absent (not null) for identified reports —
    // the unique sparse index still indexes explicit nulls and would collide.
    const reportData = {
      reportNumber,
      title,
      description,
      category,
      incidentDate: new Date(incidentDate),
      location,
      personsInvolved,
      anonymous: isAnonymous,
      reporterId,
      reporterName,
      reporterDepartment,
      reporterEmployeeId,
      severity: ['low', 'medium', 'high', 'critical'].includes(severity) ? severity : 'medium',
      priority: ['low', 'medium', 'high', 'critical'].includes(severity)
        ? severity
        : category === 'violence' ? 'critical' : 'medium',
      status: 'submitted',
      attachments: attachmentMeta,
    };
    if (isAnonymous) reportData.anonymousTrackingId = anonymousTrackingId;

    const report = await Report.create(reportData);

    // Every report gets a Case immediately (matches the frontend's merged model)
    const caseDoc = await ensureCaseForReport(report);

    // Audit log — anonymous submissions have no actor
    await AuditLog.create({
      actorId: reporterId || null,
      action: 'report_created',
      resourceType: 'report',
      resourceId: report._id,
      ipAddress: req.ip,
      userAgent: req.get('user-agent'),
      metadata: { anonymous: isAnonymous, reportNumber },
    });

    // Notify coordinators in-app
    const coordinators = await User.find({ role: 'coordinator', isActive: true }).select('_id').lean();
    await Notification.insertMany(
      coordinators.map((c) => ({
        userId: c._id,
        type: 'new_report',
        title: 'New incident report',
        message: `${reportNumber}: ${title}`,
        relatedCaseId: caseDoc._id,
        relatedReportId: report._id,
      }))
    );

    // Email notifications — fire-and-forget; failures never block the workflow
    emailService.reportConfirmation({ ...report.toObject(), reporterId }).catch((e) =>
      console.error('[email] reportConfirmation failed:', e.message));
    emailService.coordinatorsNewReport(report).catch((e) =>
      console.error('[email] coordinatorsNewReport failed:', e.message));

    const bundle = await loadBundle(caseDoc._id, { detail: false });
    const entry = serializeEntry(bundle, { detail: false });

    res.status(201).json({
      success: true,
      message: 'Report submitted successfully',
      data: { report: entry },
    });
  } catch (error) {
    next(error);
  }
};

const getReports = async (req, res, next) => {
  try {
    const user = req.user;

    if (user.role !== 'reporter') {
      return res.status(403).json({
        success: false,
        message: 'Access denied',
        errorCode: 'ACCESS_DENIED',
      });
    }

    const reports = await Report.find({ reporterId: user._id }).sort({ createdAt: -1 }).lean();
    const bundles = await Promise.all(
      reports.map(async (r) => {
        const caseDoc = r.caseId
          ? await Case.findById(r.caseId).populate('assignedCounsellor', 'name email role').lean()
          : null;
        return {
          report: { ...r, reporterId: { _id: user._id, name: user.name, email: user.email, role: user.role } },
          caseDoc,
        };
      })
    );

    res.json({ success: true, data: { reports: serializeList(bundles) } });
  } catch (error) {
    next(error);
  }
};

const getReportById = async (req, res, next) => {
  try {
    const { id } = req.params;
    const user = req.user;

    const bundle = await loadBundle(id, { detail: true });
    const report = bundle?.report;

    if (!report) {
      return res.status(404).json({
        success: false,
        message: 'Report not found',
        errorCode: 'REPORT_NOT_FOUND',
      });
    }

    // Authorization check
    if (user.role === 'reporter') {
      const rid = report.reporterId?._id || report.reporterId;
      if (report.anonymous || rid?.toString() !== user._id.toString()) {
        return res.status(403).json({
          success: false,
          message: 'Access denied',
          errorCode: 'ACCESS_DENIED',
        });
      }
    }

    // Audit log for viewing report
    await AuditLog.create({
      actorId: user._id,
      action: 'report_viewed',
      resourceType: 'report',
      resourceId: report._id,
      ipAddress: req.ip,
      userAgent: req.get('user-agent'),
    });

    res.json({
      success: true,
      data: { report: serializeEntry(bundle, { detail: true }) },
    });
  } catch (error) {
    next(error);
  }
};

const getReportByTrackingId = async (req, res, next) => {
  try {
    const { trackingId } = req.params;

    const report = await Report.findOne({ anonymousTrackingId: trackingId });

    if (!report) {
      return res.status(404).json({
        success: false,
        message: 'Report not found',
        errorCode: 'REPORT_NOT_FOUND',
      });
    }

    // For anonymous reports, only return limited information
    const responseData = {
      reportNumber: report.reportNumber,
      title: report.title,
      status: report.status,
      createdAt: report.createdAt,
      updatedAt: report.updatedAt,
    };

    res.json({
      success: true,
      data: { report: responseData },
    });
  } catch (error) {
    next(error);
  }
};

module.exports = {
  createReport,
  getReports,
  getReportById,
  getReportByTrackingId,
};
