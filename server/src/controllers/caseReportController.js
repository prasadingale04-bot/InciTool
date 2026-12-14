const Case = require('../models/Case');
const Report = require('../models/Report');
const User = require('../models/User');
const CaseReport = require('../models/CaseReport');
const AuditLog = require('../models/AuditLog');
const Notification = require('../models/Notification');
const { loadBundle, serializeCaseReport } = require('../utils/frontendSerializer');

// Counsellors may only touch cases assigned to them; coordinators see all.
const canAccessCase = (user, caseDoc) => {
  if (!caseDoc) return false;
  if (user.role === 'coordinator') return true;
  if (user.role === 'counsellor') {
    const assignee = caseDoc.assignedCounsellor?._id || caseDoc.assignedCounsellor;
    return assignee?.toString() === user._id.toString();
  }
  return false;
};

const loadCase = async (caseId) => {
  const bundle = await loadBundle(caseId);
  return bundle?.caseDoc || null;
};

const emptyReportData = async (bundle) => {
  const { report, caseDoc } = bundle;
  const reporterUser = report?.reporterId && typeof report.reporterId === 'object' ? report.reporterId : null;
  const counsellorUser = caseDoc?.assignedCounsellor && typeof caseDoc.assignedCounsellor === 'object' ? caseDoc.assignedCounsellor : null;

  return {
    caseInfo: {
      caseId: caseDoc?._id?.toString() || report?._id?.toString(),
      reportId: report?.reportNumber,
      title: report?.title,
      category: report?.category,
      incidentDate: report?.incidentDate,
      submittedAt: report?.createdAt,
      department: report?.reporterDepartment || '—',
      priority: caseDoc?.priority || report?.priority,
      status: caseDoc?.status || report?.status,
    },
    reporter: {
      type: report?.anonymous ? 'anonymous' : 'identified',
      name: report?.anonymous ? null : report?.reporterName || reporterUser?.name || null,
      employeeId: report?.anonymous ? null : report?.reporterEmployeeId || '—',
      department: report?.anonymous ? null : report?.reporterDepartment || '—',
      contact: report?.anonymous ? null : reporterUser?.email || null,
    },
    incident: {
      description: report?.description,
      location: report?.location,
      personsInvolved: report?.personsInvolved,
      witnesses: '',
      attachments: report?.attachments || [],
    },
    investigation: {
      counsellorName: counsellorUser?.name || '',
      startDate: '',
      completionDate: '',
      methodology: '',
      peopleInterviewed: '',
      activities: '',
      evidenceReviewed: '',
    },
    evidence: {
      description: '',
      type: '',
      reference: '',
      witnessStatements: '',
      observations: '',
      keyFindings: '',
    },
    outcome: {
      result: '',
      detailedFindings: '',
      reason: '',
      supportingEvidence: '',
      observations: '',
    },
    recommendations: {
      actions: '',
      corrective: '',
      preventive: '',
      responsible: '',
      completionDate: '',
      followUp: '',
    },
    closure: {
      summary: '',
      closureDate: '',
      closedBy: '',
      managementReview: 'Pending',
      remarks: '',
    },
    declaration: {
      counsellorName: '',
      counsellorId: '',
      statement:
        'I hereby declare that the information contained in this report is true and correct to the best of my knowledge, and that this investigation was conducted in accordance with organizational policy and applicable confidentiality requirements.',
      signature: '',
      submittedAt: '',
    },
  };
};

const audit = (user, action, caseDoc) =>
  AuditLog.create({
    actorId: user._id,
    action,
    resourceType: 'case',
    resourceId: caseDoc?._id,
    metadata: { caseNumber: caseDoc?.caseNumber },
  }).catch(() => {});

const listReports = async (req, res, next) => {
  try {
    const caseDoc = await loadCase(req.params.caseId);
    if (!canAccessCase(req.user, caseDoc)) {
      return res.status(caseDoc ? 403 : 404).json({
        success: false,
        message: caseDoc ? 'You may only access reports for cases assigned to you' : 'Case not found',
      });
    }
    const reports = await CaseReport.find({ caseId: caseDoc._id }).sort({ version: -1 }).lean();
    res.json({ success: true, data: { reports: reports.map(serializeCaseReport) } });
  } catch (error) {
    next(error);
  }
};

const createReport = async (req, res, next) => {
  try {
    const bundle = await loadBundle(req.params.caseId);
    const caseDoc = bundle?.caseDoc;
    if (!canAccessCase(req.user, caseDoc)) {
      return res.status(caseDoc ? 403 : 404).json({
        success: false,
        message: caseDoc ? 'You may only generate reports for cases assigned to you' : 'Case not found',
      });
    }

    const existing = await CaseReport.find({ caseId: caseDoc._id }).sort({ version: -1 }).lean();
    const latest = existing[0];
    const version = (latest?.version || 0) + 1;

    // New revision copies the latest report's data so amendments are easy
    const data = latest?.data ? JSON.parse(JSON.stringify(latest.data)) : await emptyReportData(bundle);
    if (req.body?.data && typeof req.body.data === 'object') {
      Object.assign(data, req.body.data);
    }

    const report = await CaseReport.create({
      caseId: caseDoc._id,
      version,
      status: 'draft',
      data,
      createdBy: req.user._id,
    });

    audit(req.user, 'case_report_created', caseDoc);
    res.status(201).json({ success: true, data: { report: serializeCaseReport(report.toObject()) } });
  } catch (error) {
    next(error);
  }
};

const getReport = async (req, res, next) => {
  try {
    const caseDoc = await loadCase(req.params.caseId);
    const report = await CaseReport.findOne({ _id: req.params.reportId, caseId: caseDoc?._id });
    if (!caseDoc || !report || !canAccessCase(req.user, caseDoc)) {
      return res.status(404).json({ success: false, message: 'Report not found' });
    }
    const bundle = await loadBundle(req.params.caseId, { detail: false });
    const entry = require('../utils/frontendSerializer').serializeEntry(bundle, { detail: false });
    res.json({ success: true, data: { report: serializeCaseReport(report.toObject()), case: entry } });
  } catch (error) {
    next(error);
  }
};

const updateReport = async (req, res, next) => {
  try {
    const caseDoc = await loadCase(req.params.caseId);
    const report = await CaseReport.findOne({ _id: req.params.reportId, caseId: caseDoc?._id });
    if (!caseDoc || !report || !canAccessCase(req.user, caseDoc)) {
      return res.status(404).json({ success: false, message: 'Report not found' });
    }
    if (report.status === 'finalized') {
      return res.status(409).json({ success: false, message: 'Finalized reports are read-only. Create a new revision to amend.' });
    }
    if (req.body?.data && typeof req.body.data === 'object') {
      report.data = { ...(report.data || {}), ...req.body.data };
    }
    report.markModified('data');
    await report.save();

    audit(req.user, 'case_report_updated', caseDoc);
    res.json({ success: true, data: { report: serializeCaseReport(report.toObject()) } });
  } catch (error) {
    next(error);
  }
};

const submitReport = async (req, res, next) => {
  try {
    const caseDoc = await loadCase(req.params.caseId);
    const report = await CaseReport.findOne({ _id: req.params.reportId, caseId: caseDoc?._id });
    if (!caseDoc || !report || !canAccessCase(req.user, caseDoc)) {
      return res.status(404).json({ success: false, message: 'Report not found' });
    }
    if (report.status === 'finalized') {
      return res.status(409).json({ success: false, message: 'Report is already finalized' });
    }

    const d = report.data || {};
    const missing = [];
    if (!d.outcome?.result) missing.push('Investigation Outcome');
    if (!d.outcome?.detailedFindings) missing.push('Detailed Findings');
    if (!d.closure?.summary) missing.push('Final Resolution Summary');
    if (!d.declaration?.signature?.trim?.()) missing.push('Counsellor Declaration signature');
    if (missing.length) {
      return res.status(400).json({ success: false, message: `Missing required fields: ${missing.join(', ')}` });
    }

    const now = new Date();
    d.declaration = {
      ...(d.declaration || {}),
      counsellorName: d.declaration?.counsellorName || req.user.name,
      counsellorId: d.declaration?.counsellorId || req.user._id.toString(),
      submittedAt: now.toISOString(),
    };
    d.closure = {
      ...(d.closure || {}),
      closureDate: d.closure?.closureDate || now.toISOString().slice(0, 10),
      closedBy: d.closure?.closedBy || req.user.name,
    };
    report.data = d;
    report.status = 'finalized';
    report.submittedAt = now;
    report.submittedBy = req.user._id;
    report.markModified('data');
    await report.save();

    audit(req.user, 'case_report_submitted', caseDoc);

    // Notify coordinators that a case report was submitted for review
    const coordinators = await User.find({ role: 'coordinator', isActive: true }).select('_id').lean();
    if (coordinators.length) {
      await Notification.insertMany(
        coordinators.map((c) => ({
          userId: c._id,
          type: 'case_closed',
          title: 'Case Report Submitted',
          message: `Case report v${report.version} for ${caseDoc.caseNumber} was submitted by ${req.user.name}`,
          relatedCaseId: caseDoc._id,
        }))
      );
    }

    res.json({ success: true, message: 'Report finalized successfully', data: { report: serializeCaseReport(report.toObject()) } });
  } catch (error) {
    next(error);
  }
};

const getPdfData = async (req, res, next) => {
  try {
    const caseDoc = await loadCase(req.params.caseId);
    const report = await CaseReport.findOne({ _id: req.params.reportId, caseId: caseDoc?._id });
    if (!caseDoc || !report || !canAccessCase(req.user, caseDoc)) {
      return res.status(404).json({ success: false, message: 'Report not found' });
    }
    const bundle = await loadBundle(req.params.caseId, { detail: false });
    const entry = require('../utils/frontendSerializer').serializeEntry(bundle, { detail: false });
    res.json({ success: true, data: { report: serializeCaseReport(report.toObject()), case: entry } });
  } catch (error) {
    next(error);
  }
};

// DELETE /:reportId — counsellor (assigned) or coordinator; works for drafts and finalized reports
const deleteReport = async (req, res, next) => {
  try {
    const caseDoc = await loadCase(req.params.caseId);
    const report = await CaseReport.findOne({ _id: req.params.reportId, caseId: caseDoc?._id });
    if (!caseDoc || !report || !canAccessCase(req.user, caseDoc)) {
      return res.status(404).json({ success: false, message: 'Report not found' });
    }

    await CaseReport.findByIdAndDelete(report._id);
    audit(req.user, 'case_report_deleted', caseDoc);
    res.json({ success: true, message: `Report v${report.version} deleted` });
  } catch (error) {
    next(error);
  }
};

module.exports = { listReports, createReport, getReport, updateReport, submitReport, getPdfData, deleteReport };
