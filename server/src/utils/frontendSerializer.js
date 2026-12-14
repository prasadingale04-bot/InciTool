const mongoose = require('mongoose');
const Case = require('../models/Case');
const Report = require('../models/Report');
const Message = require('../models/Message');
const CaseHistory = require('../models/CaseHistory');
const CaseReport = require('../models/CaseReport');

// ---------------------------------------------------------------------------
// Serializers — translate the normalized Report + Case documents into the
// single "case" objects the React frontend was built against (the same shape
// the previous mock backend produced).
// ---------------------------------------------------------------------------

const oid = (v) => {
  if (!v) return null;
  if (typeof v === 'object') return v._id ? v._id.toString() : null;
  return v.toString();
};

const serializeAttachment = (a) => {
  if (!a) return null;
  // Real uploaded attachment document
  if (a.originalName) {
    return { name: a.originalName, size: a.size, type: a.mimeType, id: a._id?.toString() };
  }
  // Stored metadata ({name,size,type})
  return { name: a.name || 'attachment', size: a.size || 0, type: a.type || '', id: a._id?.toString() };
};

const serializeMessage = (m) => ({
  id: m._id?.toString(),
  content: m.content,
  senderName: m.senderId?.name || 'Unknown',
  senderRole: m.senderId?.role || null,
  isCounsellor: m.senderId?.role !== 'reporter',
  at: m.createdAt,
});

const serializeNote = (n) => ({
  id: n._id?.toString() || `${n.createdAt}`,
  content: n.content,
  authorName: n.author?.name || 'Unknown',
  at: n.createdAt || n.at,
});

const ACTION_LABELS = {
  case_created: 'Case created',
  case_assigned: 'Case assigned',
  case_reassigned: 'Case reassigned',
  status_changed: 'Status changed',
  priority_changed: 'Priority changed',
  note_added: 'Investigation note added',
  note_created: 'Investigation note added',
  message_sent: 'Message sent',
  case_archived: 'Case archived',
  case_closed: 'Case closed',
  attachment_uploaded: 'Attachment uploaded',
};

const serializeTimeline = (h) => ({
  at: h.timestamp || h.createdAt,
  event: ACTION_LABELS[h.action] || h.action,
  actor: h.performedBy?.name || h.actor || 'System',
});

const serializeCaseReport = (r) => ({
  _id: r._id?.toString(),
  caseId: oid(r.caseId),
  version: r.version,
  status: r.status,
  data: r.data,
  createdAt: r.createdAt,
  updatedAt: r.updatedAt,
  submittedAt: r.submittedAt,
  submittedBy: oid(r.submittedBy),
  createdBy: oid(r.createdBy),
});

/**
 * Build the frontend-facing case object.
 * bundle: { report, caseDoc, messages?, notes?, timeline?, reports? }
 */
const serializeEntry = (bundle, { detail = false } = {}) => {
  const { report, caseDoc } = bundle;
  if (!report && !caseDoc) return null;

  const reporter = report?.reporterId && typeof report.reporterId === 'object' ? report.reporterId : null;
  const counsellor = caseDoc?.assignedCounsellor && typeof caseDoc.assignedCounsellor === 'object' ? caseDoc.assignedCounsellor : null;

  const entry = {
    _id: oid(caseDoc?._id || report?._id),
    caseId: oid(caseDoc?._id),
    reportId: oid(report?._id),
    reportNumber: report?.reportNumber || caseDoc?.caseNumber,
    caseNumber: caseDoc?.caseNumber || report?.reportNumber,
    title: report?.title || '',
    description: report?.description || '',
    category: report?.category || 'other',
    incidentDate: report?.incidentDate,
    location: report?.location || '',
    personsInvolved: report?.personsInvolved || '',
    department: report?.reporterDepartment || '—',
    anonymous: !!report?.anonymous,
    anonymousTrackingId: report?.anonymousTrackingId || null,
    reporterId: report?.anonymous ? null : oid(report?.reporterId),
    reporterName: report?.anonymous
      ? 'Anonymous Reporter'
      : report?.reporterName || reporter?.name || 'Unknown',
    reporterEmployeeId: report?.anonymous ? null : report?.reporterEmployeeId || null,
    reporterDepartment: report?.anonymous ? null : report?.reporterDepartment || null,
    status: caseDoc?.status || report?.status || 'submitted',
    priority: caseDoc?.priority || report?.priority || 'medium',
    severity: report?.severity || caseDoc?.priority || 'medium',
    assignedCounsellorId: oid(caseDoc?.assignedCounsellor),
    assignedCounsellorName: counsellor?.name || null,
    messages: detail ? (bundle.messages || []).map(serializeMessage) : [],
    notes: detail ? (bundle.notes || bundle.caseDoc?.investigationNotes || []).map(serializeNote) : [],
    timeline: detail ? (bundle.timeline || []).map(serializeTimeline) : [],
    attachments: (report?.attachments || caseDoc?.attachments || []).map(serializeAttachment).filter(Boolean),
    reports: detail ? (bundle.reports || []).map(serializeCaseReport) : [],
    createdAt: report?.createdAt || caseDoc?.createdAt,
    updatedAt: caseDoc?.updatedAt || report?.updatedAt,
    closedAt: caseDoc?.closedAt || null,
  };
  return entry;
};

// ---------------------------------------------------------------------------
// Bundle loaders — fetch everything needed to serialize a case/report.
// ---------------------------------------------------------------------------

const findCaseDoc = async (id) => {
  if (!id) return null;
  const or = [];
  if (mongoose.isValidObjectId(id)) or.push({ _id: id });
  if (or.length === 0) return null;
  return Case.findOne({ $or: or }).populate('reportId').populate('assignedCounsellor', 'name email role');
};

const findReportDoc = async (id) => {
  if (!id) return null;
  const or = [];
  if (mongoose.isValidObjectId(id)) or.push({ _id: id });
  or.push({ reportNumber: id });
  return Report.findOne({ $or: or }).populate('reporterId', 'name email role');
};

/**
 * Resolve an id (case _id, report _id, caseNumber or reportNumber) into a
 * fully populated bundle. detail=true also loads messages/notes/timeline/reports.
 */
const loadBundle = async (id, { detail = false } = {}) => {
  let caseDoc = await findCaseDoc(id);
  let report = caseDoc?.reportId && typeof caseDoc.reportId === 'object' ? caseDoc.reportId : null;

  if (!report) {
    report = await findReportDoc(id);
    if (report && !caseDoc && report.caseId) {
      caseDoc = await Case.findById(report.caseId)
        .populate('reportId')
        .populate('assignedCounsellor', 'name email role');
      if (caseDoc?.reportId && typeof caseDoc.reportId === 'object' && !report.reporterId) {
        report = await findReportDoc(caseDoc.reportId._id || caseDoc.reportId);
      }
    }
  }

  if (!report && !caseDoc) return null;
  if (!report && caseDoc?.reportId) {
    report = await Report.findById(caseDoc.reportId._id || caseDoc.reportId)
      .populate('reporterId', 'name email role');
  }

  const bundle = { report, caseDoc };
  if (!detail) return bundle;

  const caseId = caseDoc?._id;
  const [messages, timeline, reports] = await Promise.all([
    caseId
      ? Message.find({ caseId, isDeleted: false }).populate('senderId', 'name role').sort({ createdAt: 1 }).lean()
      : Promise.resolve([]),
    caseId
      ? CaseHistory.find({ caseId }).populate('performedBy', 'name').sort({ timestamp: 1 }).lean()
      : Promise.resolve([]),
    caseId
      ? CaseReport.find({ caseId }).sort({ version: -1 }).lean()
      : Promise.resolve([]),
  ]);

  bundle.messages = messages;
  bundle.timeline = timeline;
  bundle.reports = reports;
  return bundle;
};

/** Serialize a list of bundles (list views — no message/thread payloads). */
const serializeList = (bundles) =>
  bundles.map((b) => serializeEntry(b, { detail: false })).filter(Boolean);

/**
 * Build a {report, caseDoc} pair for a freshly created report — every report
 * gets a Case immediately so the frontend's merged report/case model works.
 */
const ensureCaseForReport = async (report) => {
  if (report.caseId) {
    return Case.findById(report.caseId);
  }
  const caseDoc = await Case.create({
    caseNumber: `CASE-${Date.now().toString(36).toUpperCase()}-${Math.random().toString(16).slice(2, 6).toUpperCase()}`,
    reportId: report._id,
    status: report.status || 'submitted',
    priority: report.priority || 'medium',
  });
  report.caseId = caseDoc._id;
  await report.save();
  return caseDoc;
};

module.exports = {
  serializeEntry,
  serializeList,
  serializeMessage,
  serializeCaseReport,
  loadBundle,
  ensureCaseForReport,
};
