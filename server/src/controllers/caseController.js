const crypto = require('crypto');
const Case = require('../models/Case');
const Report = require('../models/Report');
const User = require('../models/User');
const CaseHistory = require('../models/CaseHistory');
const AuditLog = require('../models/AuditLog');
const Notification = require('../models/Notification');
const Message = require('../models/Message');
const CaseReport = require('../models/CaseReport');
const emailService = require('../services/emailService');
const { loadBundle, serializeEntry, serializeList } = require('../utils/frontendSerializer');

const generateCaseNumber = () => {
  const timestamp = Date.now().toString(36).toUpperCase();
  const random = crypto.randomBytes(3).toString('hex').toUpperCase();
  return `CASE-${timestamp}-${random}`;
};

const createCase = async (req, res, next) => {
  try {
    const { reportId } = req.body;

    if (!reportId) {
      return res.status(400).json({
        success: false,
        message: 'Report ID is required',
        errorCode: 'MISSING_REPORT_ID',
      });
    }

    const report = await Report.findById(reportId);
    if (!report) {
      return res.status(404).json({
        success: false,
        message: 'Report not found',
        errorCode: 'REPORT_NOT_FOUND',
      });
    }

    if (report.caseId) {
      return res.status(400).json({
        success: false,
        message: 'Case already exists for this report',
        errorCode: 'CASE_EXISTS',
      });
    }

    const caseNumber = generateCaseNumber();

    const newCase = await Case.create({
      caseNumber,
      reportId,
      status: 'active',
    });

    // Update report with case reference
    report.caseId = newCase._id;
    report.status = 'active';
    await report.save();

    // Create case history
    await CaseHistory.create({
      caseId: newCase._id,
      action: 'case_created',
      performedBy: req.user._id,
      metadata: { reportId, caseNumber },
    });

    // Audit log
    await AuditLog.create({
      actorId: req.user._id,
      action: 'case_created',
      resourceType: 'case',
      resourceId: newCase._id,
      ipAddress: req.ip,
      userAgent: req.get('user-agent'),
      metadata: { reportId },
    });

    res.status(201).json({
      success: true,
      message: 'Case created successfully',
      data: { case: newCase },
    });
  } catch (error) {
    next(error);
  }
};

const getCases = async (req, res, next) => {
  try {
    const user = req.user;

    // Reporters cannot access the case queue
    if (user.role === 'reporter') {
      return res.status(403).json({
        success: false,
        message: 'Access denied',
        errorCode: 'ACCESS_DENIED',
      });
    }

    // Counsellors see cases assigned to them plus unassigned triage cases;
    // coordinators see everything.
    let caseQuery = {};
    if (user.role === 'counsellor') {
      caseQuery = {
        $or: [{ assignedCounsellor: user._id }, { assignedCounsellor: null }],
      };
    }

    const { status, priority, assignedCounsellor, category, q } = req.query;
    if (status) caseQuery.status = status;
    if (priority) caseQuery.priority = priority;
    if (assignedCounsellor === 'unassigned') caseQuery.assignedCounsellor = null;
    else if (assignedCounsellor) caseQuery.assignedCounsellor = assignedCounsellor;

    let cases = await Case.find(caseQuery)
      .populate('reportId')
      .populate('assignedCounsellor', 'name email role')
      .sort({ updatedAt: -1 })
      .lean();

    // Category/search filters live on the Report document
    if (category || q) {
      const reportIds = cases.map((c) => c.reportId?._id || c.reportId).filter(Boolean);
      const reports = await Report.find({ _id: { $in: reportIds } }).lean();
      const byId = new Map(reports.map((r) => [r._id.toString(), r]));
      cases = cases.filter((c) => {
        const r = byId.get((c.reportId?._id || c.reportId)?.toString());
        if (!r) return false;
        if (category && r.category !== category) return false;
        if (q) {
          const hay = `${r.reportNumber} ${r.title} ${c.caseNumber} ${c.assignedCounsellor?.name || ''}`.toLowerCase();
          if (!hay.includes(q.toLowerCase())) return false;
        }
        return true;
      });
    }

    const bundles = cases.map((c) => ({
      report: c.reportId && typeof c.reportId === 'object' ? c.reportId : null,
      caseDoc: c,
    }));
    // Ensure reporterId is populated for serializer name fallback
    const reportIds = bundles.map((b) => b.report?._id).filter(Boolean);
    const reporters = await User.find({ _id: { $in: bundles.map((b) => b.report?.reporterId).filter(Boolean) } })
      .select('name email role')
      .lean();
    const reporterById = new Map(reporters.map((u) => [u._id.toString(), u]));
    for (const b of bundles) {
      if (b.report?.reporterId && !b.report.reporterId.name) {
        b.report.reporterId = reporterById.get(b.report.reporterId.toString()) || b.report.reporterId;
      }
    }

    res.json({ success: true, data: { cases: serializeList(bundles) } });
  } catch (error) {
    next(error);
  }
};

const getCaseById = async (req, res, next) => {
  try {
    const bundle = await loadBundle(req.params.id, { detail: true });
    if (!bundle || (!bundle.report && !bundle.caseDoc)) {
      return res.status(404).json({
        success: false,
        message: 'Case not found',
        errorCode: 'CASE_NOT_FOUND',
      });
    }

    // Authorization: coordinator sees all; counsellor sees all cases
    // (assignment is enforced for report generation, not viewing);
    // reporters may only view their own identified reports.
    const user = req.user;
    if (user.role === 'reporter') {
      const rid = bundle.report?.reporterId;
      const ridStr = rid?._id?.toString() || rid?.toString();
      if (bundle.report?.anonymous || ridStr !== user._id.toString()) {
        return res.status(403).json({
          success: false,
          message: 'Access denied',
          errorCode: 'ACCESS_DENIED',
        });
      }
    }

    res.json({
      success: true,
      data: { case: serializeEntry(bundle, { detail: true }) },
    });
  } catch (error) {
    next(error);
  }
};

// Unified PATCH /api/cases/:id — { status?, priority?, note? }
const updateCaseCompat = async (req, res, next) => {
  try {
    const bundle = await loadBundle(req.params.id);
    const caseDoc = bundle?.caseDoc;
    if (!caseDoc) {
      return res.status(404).json({ success: false, message: 'Case not found', errorCode: 'CASE_NOT_FOUND' });
    }

    const { status, priority, note } = req.body || {};
    const previousStatus = caseDoc.status;
    const previousPriority = caseDoc.priority;
    let changed = false;

    if (status && status !== previousStatus) {
      caseDoc.status = status;
      if (status === 'closed') caseDoc.closedAt = new Date();
      changed = true;
      await CaseHistory.create({
        caseId: caseDoc._id,
        action: 'status_changed',
        previousValue: previousStatus,
        newValue: status,
        performedBy: req.user._id,
      });
      await AuditLog.create({
        actorId: req.user._id,
        action: 'status_changed',
        resourceType: 'case',
        resourceId: caseDoc._id,
        metadata: { previousStatus, newStatus: status },
        ipAddress: req.ip,
        userAgent: req.get('user-agent'),
      });
    }

    if (priority && priority !== previousPriority) {
      caseDoc.priority = priority;
      changed = true;
      await CaseHistory.create({
        caseId: caseDoc._id,
        action: 'priority_changed',
        previousValue: previousPriority,
        newValue: priority,
        performedBy: req.user._id,
      });
    }

    if (note && note.trim()) {
      caseDoc.investigationNotes.push({
        content: note.trim(),
        author: req.user._id,
        createdAt: new Date(),
      });
      await CaseHistory.create({
        caseId: caseDoc._id,
        action: 'note_added',
        performedBy: req.user._id,
        metadata: { noteContent: note.trim() },
      });
      await AuditLog.create({
        actorId: req.user._id,
        action: 'note_created',
        resourceType: 'case',
        resourceId: caseDoc._id,
        ipAddress: req.ip,
        userAgent: req.get('user-agent'),
      });
    }

    if (changed || note) await caseDoc.save();

    // In-app notification + email fan-out (fire-and-forget)
    if (status && status !== previousStatus) {
      const report = bundle.report;
      if (report && !report.anonymous && report.reporterId) {
        const reporter = await User.findById(report.reporterId._id || report.reporterId).lean();
        if (reporter) {
          const type = status === 'awaiting_information' ? 'request_information'
            : ['resolved', 'closed'].includes(status) ? 'case_closed' : 'status_changed';
          await Notification.create({
            userId: reporter._id,
            type,
            title: 'Case Status Update',
            message: `Case ${caseDoc.caseNumber} status changed to ${status.replace(/_/g, ' ')}`,
            relatedCaseId: caseDoc._id,
          });
        }
      }
      emailService.caseStatusChanged(caseDoc, previousStatus, status, req.user.name)
        .catch((e) => console.error('[email] caseStatusChanged failed:', e.message));
    }
    if (priority && priority !== previousPriority && ['high', 'critical'].includes(priority)) {
      emailService.casePriorityEscalated(caseDoc, priority, req.user.name)
        .catch((e) => console.error('[email] casePriorityEscalated failed:', e.message));
    }

    const fresh = await loadBundle(req.params.id, { detail: true });
    res.json({ success: true, message: 'Case updated successfully', data: { case: serializeEntry(fresh, { detail: true }) } });
  } catch (error) {
    next(error);
  }
};

// DELETE /api/cases/:id — coordinator only (enforced at route level)
const deleteCase = async (req, res, next) => {
  try {
    const bundle = await loadBundle(req.params.id);
    const caseDoc = bundle?.caseDoc;
    if (!caseDoc) {
      return res.status(404).json({ success: false, message: 'Case not found', errorCode: 'CASE_NOT_FOUND' });
    }

    await Promise.all([
      Message.deleteMany({ caseId: caseDoc._id }),
      CaseReport.deleteMany({ caseId: caseDoc._id }),
      CaseHistory.deleteMany({ caseId: caseDoc._id }),
      Notification.deleteMany({ relatedCaseId: caseDoc._id }),
    ]);
    await Case.findByIdAndDelete(caseDoc._id);
    if (bundle.report?.caseId) {
      await Report.findByIdAndUpdate(bundle.report._id, { $set: { caseId: null, status: 'submitted' } });
    }

    await AuditLog.create({
      actorId: req.user._id,
      action: 'case_deleted',
      resourceType: 'case',
      resourceId: caseDoc._id,
      metadata: { caseNumber: caseDoc.caseNumber },
      ipAddress: req.ip,
      userAgent: req.get('user-agent'),
    });

    res.json({ success: true, message: 'Case deleted' });
  } catch (error) {
    next(error);
  }
};

// POST /api/cases/:id/messages { content } — receiver resolved automatically
const postCaseMessage = async (req, res, next) => {
  try {
    const { content } = req.body || {};
    if (!content || !content.trim()) {
      return res.status(400).json({ success: false, message: 'Message content is required', errorCode: 'MISSING_CONTENT' });
    }

    const bundle = await loadBundle(req.params.id);
    const caseDoc = bundle?.caseDoc;
    const report = bundle?.report;
    if (!caseDoc || !report) {
      return res.status(404).json({ success: false, message: 'Case not found', errorCode: 'CASE_NOT_FOUND' });
    }

    const user = req.user;
    // Reporter may only message their own identified report's case
    if (user.role === 'reporter') {
      const rid = report.reporterId?._id || report.reporterId;
      if (report.anonymous || rid?.toString() !== user._id.toString()) {
        return res.status(403).json({ success: false, message: 'Access denied', errorCode: 'ACCESS_DENIED' });
      }
    }

    // Receiver: reporter → assigned counsellor; counsellor/coordinator → reporter
    let receiverId = null;
    if (user.role === 'reporter') {
      receiverId = caseDoc.assignedCounsellor?._id || caseDoc.assignedCounsellor;
    } else {
      receiverId = report.reporterId?._id || report.reporterId;
    }
    if (!receiverId) {
      return res.status(400).json({ success: false, message: 'No recipient available for this case yet', errorCode: 'NO_RECIPIENT' });
    }

    const message = await Message.create({
      caseId: caseDoc._id,
      senderId: user._id,
      receiverId,
      content: content.trim(),
    });

    const receiver = await User.findById(receiverId).lean();
    if (receiver) {
      const additionalInfo = user.role === 'reporter' && caseDoc.status === 'awaiting_information';
      await Notification.create({
        userId: receiver._id,
        type: 'new_message',
        title: 'New Message',
        message: `You have a new secure message on case ${caseDoc.caseNumber}`,
        relatedCaseId: caseDoc._id,
      });
      if (global.io) {
        global.io.to(`case-${caseDoc._id}`).emit('new-message', { message });
      }
      emailService.newMessage(caseDoc, receiver, { additionalInfo })
        .catch((e) => console.error('[email] newMessage failed:', e.message));
    }

    await AuditLog.create({
      actorId: user._id,
      action: 'message_sent',
      resourceType: 'message',
      resourceId: message._id,
      metadata: { caseId: caseDoc._id },
      ipAddress: req.ip,
      userAgent: req.get('user-agent'),
    });

    const fresh = await loadBundle(req.params.id, { detail: true });
    res.status(201).json({
      success: true,
      message: 'Message sent successfully',
      data: { case: serializeEntry(fresh, { detail: true }) },
    });
  } catch (error) {
    next(error);
  }
};

const assignCase = async (req, res, next) => {
  try {
    const { id } = req.params;
    const { counsellorId } = req.body;

    if (!counsellorId) {
      return res.status(400).json({
        success: false,
        message: 'Counsellor ID is required',
        errorCode: 'MISSING_COUNSELLOR_ID',
      });
    }

    const bundle = await loadBundle(id);
    const caseRecord = bundle?.caseDoc;
    if (!caseRecord) {
      return res.status(404).json({
        success: false,
        message: 'Case not found',
        errorCode: 'CASE_NOT_FOUND',
      });
    }

    const counsellor = await User.findById(counsellorId).select('name email role').lean();
    if (!counsellor || counsellor.role !== 'counsellor' || counsellor.isActive === false) {
      return res.status(400).json({
        success: false,
        message: 'Invalid counsellor',
        errorCode: 'INVALID_COUNSELLOR',
      });
    }

    const previousCounsellor = caseRecord.assignedCounsellor?._id || caseRecord.assignedCounsellor;
    caseRecord.assignedCounsellor = counsellorId;
    caseRecord.status = 'assigned';
    await caseRecord.save();

    // Create case history
    await CaseHistory.create({
      caseId: caseRecord._id,
      action: 'case_assigned',
      previousValue: previousCounsellor,
      newValue: counsellorId,
      performedBy: req.user._id,
    });

    // Audit log
    await AuditLog.create({
      actorId: req.user._id,
      action: 'case_assigned',
      resourceType: 'case',
      resourceId: caseRecord._id,
      ipAddress: req.ip,
      userAgent: req.get('user-agent'),
      metadata: { counsellorId, previousCounsellor },
    });

    // Notify assigned counsellor
    await Notification.create({
      userId: counsellorId,
      type: 'case_assigned',
      title: 'New Case Assigned',
      message: `Case ${caseRecord.caseNumber} has been assigned to you`,
      relatedCaseId: caseRecord._id,
    });

    // Email the assigned counsellor (assignment or reassignment)
    emailService.caseAssigned(caseRecord, counsellor, {
      reassigned: Boolean(previousCounsellor),
      actorName: req.user.name,
    }).catch((e) => console.error('[email] caseAssigned failed:', e.message));

    const fresh = await loadBundle(id, { detail: true });
    res.json({
      success: true,
      message: 'Case assigned successfully',
      data: { case: serializeEntry(fresh, { detail: true }) },
    });
  } catch (error) {
    next(error);
  }
};

const updateCaseStatus = async (req, res, next) => {
  try {
    const { id } = req.params;
    const { status, priority } = req.body;

    const caseRecord = await Case.findById(id);
    if (!caseRecord) {
      return res.status(404).json({
        success: false,
        message: 'Case not found',
        errorCode: 'CASE_NOT_FOUND',
      });
    }

    const previousStatus = caseRecord.status;
    const previousPriority = caseRecord.priority;

    if (status) {
      caseRecord.status = status;
      
      // Set closedAt if case is closed
      if (status === 'closed') {
        caseRecord.closedAt = new Date();
      }
    }

    if (priority) {
      caseRecord.priority = priority;
    }

    await caseRecord.save();

    // Create case history
    if (status && status !== previousStatus) {
      await CaseHistory.create({
        caseId: caseRecord._id,
        action: 'status_changed',
        previousValue: previousStatus,
        newValue: status,
        performedBy: req.user._id,
      });

      // Audit log
      await AuditLog.create({
        actorId: req.user._id,
        action: 'status_changed',
        resourceType: 'case',
        resourceId: caseRecord._id,
        ipAddress: req.ip,
        userAgent: req.get('user-agent'),
        metadata: { previousStatus, newStatus: status },
      });
    }

    if (priority && priority !== previousPriority) {
      await CaseHistory.create({
        caseId: caseRecord._id,
        action: 'priority_changed',
        previousValue: previousPriority,
        newValue: priority,
        performedBy: req.user._id,
      });

      // Escalation email to counsellor + coordinators
      emailService.casePriorityEscalated(caseRecord, priority, req.user.name)
        .catch((e) => console.error('[email] casePriorityEscalated failed:', e.message));
    }

    // Status-change emails: reporter updates + coordinator review/closure alerts
    if (status && status !== previousStatus) {
      emailService.caseStatusChanged(caseRecord, previousStatus, status, req.user.name)
        .catch((e) => console.error('[email] caseStatusChanged failed:', e.message));
    }

    res.json({
      success: true,
      message: 'Case updated successfully',
      data: { case: caseRecord },
    });
  } catch (error) {
    next(error);
  }
};

const addInvestigationNote = async (req, res, next) => {
  try {
    const { id } = req.params;
    const { content } = req.body;

    if (!content) {
      return res.status(400).json({
        success: false,
        message: 'Note content is required',
        errorCode: 'MISSING_CONTENT',
      });
    }

    const caseRecord = await Case.findById(id);
    if (!caseRecord) {
      return res.status(404).json({
        success: false,
        message: 'Case not found',
        errorCode: 'CASE_NOT_FOUND',
      });
    }

    caseRecord.investigationNotes.push({
      content,
      author: req.user._id,
      createdAt: new Date(),
    });

    await caseRecord.save();

    // Create case history
    await CaseHistory.create({
      caseId: caseRecord._id,
      action: 'note_added',
      performedBy: req.user._id,
      metadata: { noteContent: content },
    });

    // Audit log
    await AuditLog.create({
      actorId: req.user._id,
      action: 'note_created',
      resourceType: 'case',
      resourceId: caseRecord._id,
      ipAddress: req.ip,
      userAgent: req.get('user-agent'),
    });

    res.json({
      success: true,
      message: 'Investigation note added successfully',
      data: { case: caseRecord },
    });
  } catch (error) {
    next(error);
  }
};

const archiveCase = async (req, res, next) => {
  try {
    const { id } = req.params;

    const caseRecord = await Case.findById(id);
    if (!caseRecord) {
      return res.status(404).json({
        success: false,
        message: 'Case not found',
        errorCode: 'CASE_NOT_FOUND',
      });
    }

    if (caseRecord.status !== 'closed') {
      return res.status(400).json({
        success: false,
        message: 'Only closed cases can be archived',
        errorCode: 'INVALID_STATUS',
      });
    }

    caseRecord.status = 'archived';
    caseRecord.archivedAt = new Date();
    await caseRecord.save();

    // Create case history
    await CaseHistory.create({
      caseId: caseRecord._id,
      action: 'case_archived',
      performedBy: req.user._id,
    });

    // Audit log
    await AuditLog.create({
      actorId: req.user._id,
      action: 'case_archived',
      resourceType: 'case',
      resourceId: caseRecord._id,
      ipAddress: req.ip,
      userAgent: req.get('user-agent'),
    });

    // Closure notification to coordinators
    const coordinators = await User.find({ role: 'coordinator', isActive: true }).lean();
    emailService.notifyUsers(coordinators, 'case_closure', {
      caseNumber: caseRecord.caseNumber,
    }, { caseId: caseRecord._id, dedupKey: `closure-${caseRecord._id}-archived` })
      .catch((e) => console.error('[email] archive closure notify failed:', e.message));

    res.json({
      success: true,
      message: 'Case archived successfully',
      data: { case: caseRecord },
    });
  } catch (error) {
    next(error);
  }
};

module.exports = {
  createCase,
  getCases,
  getCaseById,
  assignCase,
  updateCaseStatus,
  addInvestigationNote,
  archiveCase,
  updateCaseCompat,
  deleteCase,
  postCaseMessage,
};
