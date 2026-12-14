const mongoose = require('mongoose');
const { Note, NOTE_TYPES_CASE, SESSION_MODES } = require('../models/Note');
const Case = require('../models/Case');
const Report = require('../models/Report');
const CounsellingAppointment = require('../models/CounsellingAppointment');
const User = require('../models/User');
const AuditLog = require('../models/AuditLog');
const { encryptText, decryptText } = require('../utils/crypto');

// Free-text content fields are encrypted at rest (enc: prefix via crypto util)
const ENCRYPTED_FIELDS = [
  'description', 'keyObservations', 'importantPoints', 'furtherActionRequired',
  'reasonForCounselling', 'employeeConcerns', 'discussionSummary',
  'counsellorObservations', 'guidanceProvided', 'additionalRemarks',
];

const audit = (user, action, resourceId, metadata = {}) =>
  AuditLog.create({
    actorId: user?._id || null,
    action,
    resourceType: 'note',
    resourceId,
    metadata,
  }).catch(() => {});

const encryptFields = (obj) => {
  ENCRYPTED_FIELDS.forEach((f) => {
    if (typeof obj[f] === 'string' && obj[f] && !obj[f].startsWith('enc:')) {
      obj[f] = encryptText(obj[f]);
    }
  });
};

const decryptFields = (obj) => {
  const out = { ...obj };
  ENCRYPTED_FIELDS.forEach((f) => {
    if (typeof out[f] === 'string') out[f] = decryptText(out[f]);
  });
  return out;
};

const snapshotFields = (doc) => {
  const snap = {};
  ENCRYPTED_FIELDS.forEach((f) => { snap[f] = doc[f] || ''; });
  return snap;
};

const idOf = (v) => (v && typeof v === 'object' ? v._id?.toString() : v?.toString());

// ---- Access control ----
// Case notes: assigned counsellor of the case, or the note's creator.
// Counselling notes: assigned counsellor of the appointment, or creator.
// Coordinators/management/reporters have NO access (enforced by role guard too).
const canAccessNote = async (note, user) => {
  if (note.createdBy?.toString() === user._id.toString()) return true;
  if (note.type === 'case' && note.caseId) {
    const c = await Case.findById(idOf(note.caseId)).select('assignedCounsellor').lean();
    return c && idOf(c.assignedCounsellor) === user._id.toString();
  }
  if (note.type === 'counselling' && note.appointmentId) {
    const a = await CounsellingAppointment.findById(idOf(note.appointmentId)).select('counsellorId').lean();
    return a && idOf(a.counsellorId) === user._id.toString();
  }
  return false;
};

const serializeNote = (n) => ({
  _id: n._id,
  type: n.type,
  title: n.title,
  noteDate: n.noteDate,
  status: n.status,
  tags: n.tags || [],
  caseId: n.caseId?._id || n.caseId || null,
  caseNumber: n.caseId?.caseNumber || null,
  caseStatus: n.caseId?.status || null,
  caseCategory: n.caseCategory || '',
  noteType: n.noteType || null,
  employeeId: n.employeeId?._id || n.employeeId || null,
  employeeName: n.employeeId?.name || null,
  appointmentId: n.appointmentId?._id || n.appointmentId || null,
  appointmentRef: n.appointmentId?.appointmentId || null,
  sessionDate: n.sessionDate,
  sessionMode: n.sessionMode,
  followUpRequired: n.followUpRequired,
  nextFollowUpDate: n.nextFollowUpDate,
  attachments: n.attachments || [],
  createdBy: n.createdBy?._id || n.createdBy || null,
  createdByName: n.createdBy?.name || null,
  revisionCount: (n.revisions || []).length,
  createdAt: n.createdAt,
  updatedAt: n.updatedAt,
  ...decryptFields({
    description: n.description, keyObservations: n.keyObservations,
    importantPoints: n.importantPoints, furtherActionRequired: n.furtherActionRequired,
    reasonForCounselling: n.reasonForCounselling, employeeConcerns: n.employeeConcerns,
    discussionSummary: n.discussionSummary, counsellorObservations: n.counsellorObservations,
    guidanceProvided: n.guidanceProvided, additionalRemarks: n.additionalRemarks,
  }),
});

const serializeRevision = (r) => ({
  at: r.at,
  actorName: r.actorId?.name || null,
  ...decryptFields(r.snapshot || {}),
});

// ---------------------------------------------------------------------------
// Meta — dropdown sources: assigned cases + counselling appointments
// ---------------------------------------------------------------------------
const getMeta = async (req, res, next) => {
  try {
    const uid = req.user._id;
    const [cases, appointments] = await Promise.all([
      Case.find({ assignedCounsellor: uid })
        .populate('reportId', 'category reportNumber title')
        .sort({ createdAt: -1 }).limit(200).lean(),
      CounsellingAppointment.find({ counsellorId: uid })
        .populate('requesterId', 'name employeeId')
        .sort({ scheduledDate: -1, createdAt: -1 }).limit(200).lean(),
    ]);
    res.json({
      success: true,
      data: {
        cases: cases.map((c) => ({
          _id: c._id,
          caseNumber: c.caseNumber,
          status: c.status,
          category: c.reportId?.category || '',
          title: c.reportId?.title || '',
        })),
        appointments: appointments.map((a) => ({
          _id: a._id,
          appointmentId: a.appointmentId,
          status: a.status,
          sessionDate: a.scheduledDate || a.preferredDate || null,
          sessionMode: a.mode || 'in_person',
          employeeId: a.requesterId?._id || null,
          employeeName: a.requesterId?.name || 'Unknown',
          employeeRef: a.requesterId?.employeeId || '',
        })),
      },
    });
  } catch (error) { next(error); }
};

const getSummary = async (req, res, next) => {
  try {
    const uid = req.user._id;
    const [caseNotes, counsellingNotes, drafts, recentlyUpdated] = await Promise.all([
      Note.countDocuments({ createdBy: uid, type: 'case' }),
      Note.countDocuments({ createdBy: uid, type: 'counselling' }),
      Note.countDocuments({ createdBy: uid, status: 'draft' }),
      Note.countDocuments({ createdBy: uid, updatedAt: { $gte: new Date(Date.now() - 7 * 864e5) } }),
    ]);
    res.json({ success: true, data: { caseNotes, counsellingNotes, drafts, recentlyUpdated } });
  } catch (error) { next(error); }
};

const listNotes = async (req, res, next) => {
  try {
    const { type, q, status, noteType, from, to, sort, page = 1, limit = 20 } = req.query;
    const query = { createdBy: req.user._id }; // counsellors see their own notes; access re-checked per record
    if (type === 'case' || type === 'counselling') query.type = type;
    if (status === 'draft' || status === 'saved') query.status = status;
    if (noteType && NOTE_TYPES_CASE.includes(noteType)) query.noteType = noteType;
    if (from || to) {
      query.noteDate = {};
      if (from) query.noteDate.$gte = new Date(from);
      if (to) query.noteDate.$lte = new Date(to + 'T23:59:59');
    }
    if (q) {
      query.$or = [
        { title: new RegExp(q.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'i') },
        { tags: q.toLowerCase() },
        { caseId: mongoose.Types.ObjectId.isValid(q) ? q : null },
      ].filter((c) => Object.values(c).some(Boolean));
    }

    const sortMap = {
      newest: { noteDate: -1, createdAt: -1 }, oldest: { noteDate: 1, createdAt: 1 },
      updated: { updatedAt: -1 }, title_asc: { title: 1 },
    };
    const sortOpt = sortMap[sort] || sortMap.newest;
    const lim = Math.min(parseInt(limit) || 20, 100);
    const pg = Math.max(parseInt(page) || 1, 1);

    const [items, total] = await Promise.all([
      Note.find(query)
        .populate('caseId', 'caseNumber status')
        .populate('employeeId', 'name')
        .populate('appointmentId', 'appointmentId')
        .populate('createdBy', 'name')
        .sort(sortOpt).skip((pg - 1) * lim).limit(lim).lean(),
      Note.countDocuments(query),
    ]);

    res.json({
      success: true,
      data: {
        notes: items.map((n) => serializeNote(n)),
        total, page: pg, pages: Math.ceil(total / lim),
      },
    });
  } catch (error) { next(error); }
};

const createNote = async (req, res, next) => {
  try {
    const b = req.body || {};
    if (!b.title?.trim()) return res.status(400).json({ success: false, message: 'Title is required' });
    if (!['case', 'counselling'].includes(b.type)) {
      return res.status(400).json({ success: false, message: 'Invalid note type' });
    }

    const data = {
      type: b.type,
      title: b.title.trim(),
      noteDate: b.noteDate ? new Date(b.noteDate) : new Date(),
      status: b.status === 'draft' ? 'draft' : 'saved',
      tags: Array.isArray(b.tags) ? b.tags : String(b.tags || '').split(',').map((t) => t.trim().toLowerCase()).filter(Boolean),
      attachments: Array.isArray(b.attachments) ? b.attachments.slice(0, 10) : [],
      createdBy: req.user._id,
      updatedBy: req.user._id,
    };

    if (b.type === 'case') {
      if (!b.caseId || !mongoose.Types.ObjectId.isValid(b.caseId)) {
        return res.status(400).json({ success: false, message: 'A case must be selected' });
      }
      const c = await Case.findById(b.caseId).populate('reportId', 'category').lean();
      if (!c) return res.status(404).json({ success: false, message: 'Case not found' });
      // Only the assigned counsellor may create case notes for it
      if (idOf(c.assignedCounsellor) !== req.user._id.toString()) {
        return res.status(403).json({ success: false, message: 'You can only add notes to cases assigned to you', errorCode: 'ACCESS_DENIED' });
      }
      data.caseId = c._id;
      data.caseCategory = c.reportId?.category || b.caseCategory || '';
      data.noteType = NOTE_TYPES_CASE.includes(b.noteType) ? b.noteType : 'other';
      data.description = b.description || '';
      data.keyObservations = b.keyObservations || '';
      data.importantPoints = b.importantPoints || '';
      data.furtherActionRequired = b.furtherActionRequired || '';
    } else {
      if (!b.appointmentId || !mongoose.Types.ObjectId.isValid(b.appointmentId)) {
        return res.status(400).json({ success: false, message: 'A counselling session must be selected' });
      }
      const appt = await CounsellingAppointment.findById(b.appointmentId).lean();
      if (!appt) return res.status(404).json({ success: false, message: 'Session not found' });
      if (idOf(appt.counsellorId) !== req.user._id.toString()) {
        return res.status(403).json({ success: false, message: 'You can only add notes to your own sessions', errorCode: 'ACCESS_DENIED' });
      }
      data.appointmentId = appt._id;
      data.employeeId = appt.requesterId;
      data.sessionDate = b.sessionDate ? new Date(b.sessionDate) : (appt.scheduledDate || appt.preferredDate || null);
      data.sessionMode = SESSION_MODES.includes(b.sessionMode) ? b.sessionMode : (appt.mode || 'in_person');
      data.reasonForCounselling = b.reasonForCounselling || '';
      data.employeeConcerns = b.employeeConcerns || '';
      data.discussionSummary = b.discussionSummary || '';
      data.counsellorObservations = b.counsellorObservations || '';
      data.guidanceProvided = b.guidanceProvided || '';
      data.followUpRequired = Boolean(b.followUpRequired);
      data.nextFollowUpDate = b.nextFollowUpDate ? new Date(b.nextFollowUpDate) : null;
      data.additionalRemarks = b.additionalRemarks || '';
      data.importantPoints = b.importantPoints || '';
    }

    encryptFields(data);
    const note = await Note.create(data);
    audit(req.user, 'note_created', note._id, { type: note.type, title: note.title });

    const populated = await Note.findById(note._id)
      .populate('caseId', 'caseNumber status')
      .populate('employeeId', 'name')
      .populate('appointmentId', 'appointmentId')
      .populate('createdBy', 'name').lean();
    res.status(201).json({ success: true, data: { note: serializeNote(populated) } });
  } catch (error) { next(error); }
};

const getNote = async (req, res, next) => {
  try {
    const note = await Note.findById(req.params.id)
      .populate('caseId', 'caseNumber status')
      .populate('employeeId', 'name')
      .populate('appointmentId', 'appointmentId')
      .populate('createdBy', 'name')
      .populate('revisions.actorId', 'name').lean();
    if (!note) return res.status(404).json({ success: false, message: 'Note not found' });
    const allowed = note.createdBy?._id?.toString() === req.user._id.toString()
      || await canAccessNote(note, req.user);
    if (!allowed) {
      audit(req.user, 'note_viewed', note._id, { denied: true });
      return res.status(403).json({ success: false, message: 'Access denied', errorCode: 'ACCESS_DENIED' });
    }
    audit(req.user, 'note_viewed', note._id, { type: note.type });
    res.json({
      success: true,
      data: {
        note: serializeNote(note),
        revisions: (note.revisions || []).slice(-20).reverse().map(serializeRevision),
      },
    });
  } catch (error) { next(error); }
};

const updateNote = async (req, res, next) => {
  try {
    const note = await Note.findById(req.params.id);
    if (!note) return res.status(404).json({ success: false, message: 'Note not found' });
    if (!(await canAccessNote(note, req.user))) {
      return res.status(403).json({ success: false, message: 'Access denied', errorCode: 'ACCESS_DENIED' });
    }

    const b = req.body || {};
    const contentChanged = ENCRYPTED_FIELDS.some((f) => b[f] !== undefined);
    if (contentChanged) {
      note.revisions.push({ actorId: req.user._id, snapshot: snapshotFields(note) });
      if (note.revisions.length > 20) note.revisions = note.revisions.slice(-20);
    }

    if (b.title !== undefined) {
      if (!b.title?.trim()) return res.status(400).json({ success: false, message: 'Title cannot be empty' });
      note.title = b.title.trim();
    }
    if (b.noteDate !== undefined) note.noteDate = new Date(b.noteDate);
    if (b.status !== undefined && ['draft', 'saved'].includes(b.status)) note.status = b.status;
    if (b.tags !== undefined) note.tags = Array.isArray(b.tags) ? b.tags : String(b.tags).split(',').map((t) => t.trim().toLowerCase()).filter(Boolean);
    if (b.attachments !== undefined) note.attachments = Array.isArray(b.attachments) ? b.attachments.slice(0, 10) : [];

    ENCRYPTED_FIELDS.forEach((f) => {
      if (b[f] !== undefined) note[f] = b[f] || '';
    });
    if (b.noteType !== undefined && NOTE_TYPES_CASE.includes(b.noteType)) note.noteType = b.noteType;
    if (b.sessionMode !== undefined && SESSION_MODES.includes(b.sessionMode)) note.sessionMode = b.sessionMode;
    if (b.followUpRequired !== undefined) note.followUpRequired = Boolean(b.followUpRequired);
    if (b.nextFollowUpDate !== undefined) note.nextFollowUpDate = b.nextFollowUpDate ? new Date(b.nextFollowUpDate) : null;
    if (b.caseCategory !== undefined) note.caseCategory = b.caseCategory;

    note.updatedBy = req.user._id;
    // Re-encrypt only fields that were provided plaintext
    ENCRYPTED_FIELDS.forEach((f) => {
      if (b[f] !== undefined && typeof note[f] === 'string' && note[f] && !note[f].startsWith('enc:')) {
        note[f] = encryptText(note[f]);
      }
    });

    await note.save();
    audit(req.user, 'note_updated', note._id, { type: note.type });

    const populated = await Note.findById(note._id)
      .populate('caseId', 'caseNumber status')
      .populate('employeeId', 'name')
      .populate('appointmentId', 'appointmentId')
      .populate('createdBy', 'name').lean();
    res.json({ success: true, data: { note: serializeNote(populated) } });
  } catch (error) { next(error); }
};

const deleteNote = async (req, res, next) => {
  try {
    const note = await Note.findById(req.params.id);
    if (!note) return res.status(404).json({ success: false, message: 'Note not found' });
    // Only the creator or the currently-assigned counsellor may delete
    if (!(await canAccessNote(note, req.user))) {
      return res.status(403).json({ success: false, message: 'Access denied', errorCode: 'ACCESS_DENIED' });
    }
    await Note.deleteOne({ _id: note._id });
    audit(req.user, 'note_deleted', note._id, { type: note.type, title: note.title });
    res.json({ success: true, message: 'Note deleted' });
  } catch (error) { next(error); }
};

module.exports = { getMeta, getSummary, listNotes, createNote, getNote, updateNote, deleteNote };
