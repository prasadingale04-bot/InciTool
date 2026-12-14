const User = require('../models/User');
const Report = require('../models/Report');
const Case = require('../models/Case');
const AuditLog = require('../models/AuditLog');
const CaseReport = require('../models/CaseReport');
const { serializeList, loadBundle } = require('../utils/frontendSerializer');

const ACTIVE_STATUSES = ['submitted', 'under_review', 'active', 'assigned', 'investigation_in_progress', 'awaiting_information'];

// ---- Counsellor directory ----
const getCounsellors = async (req, res, next) => {
  try {
    const counsellors = await User.find({ role: 'counsellor' }).sort({ createdAt: 1 }).lean();
    const result = await Promise.all(
      counsellors.map(async (u) => ({
        id: u._id,
        name: u.name,
        email: u.email,
        status: u.isActive ? 'active' : 'inactive',
        activeCases: await Case.countDocuments({ assignedCounsellor: u._id, status: { $in: ACTIVE_STATUSES } }),
        totalCases: await Case.countDocuments({ assignedCounsellor: u._id }),
        createdAt: u.createdAt,
      }))
    );
    res.json({ success: true, data: { counsellors: result } });
  } catch (error) {
    next(error);
  }
};

const createCounsellor = async (req, res, next) => {
  try {
    const { name, email, password } = req.body;
    if (!name || !email || !password) {
      return res.status(400).json({ success: false, message: 'Name, email and password are required', errorCode: 'MISSING_FIELDS' });
    }
    if (password.length < 8) {
      return res.status(400).json({ success: false, message: 'Password must be at least 8 characters', errorCode: 'PASSWORD_TOO_SHORT' });
    }
    const existing = await User.findOne({ email: email.toLowerCase() });
    if (existing) {
      return res.status(409).json({ success: false, message: 'Email already registered', errorCode: 'EMAIL_EXISTS' });
    }
    const user = await User.create({
      name,
      email: email.toLowerCase(),
      passwordHash: password,
      role: 'counsellor',
      isEmailVerified: true,
    });

    await AuditLog.create({
      actorId: req.user._id,
      action: 'user_created',
      resourceType: 'user',
      resourceId: user._id,
      metadata: { role: 'counsellor', email: user.email },
      ipAddress: req.ip,
      userAgent: req.get('user-agent'),
    });

    res.status(201).json({
      success: true,
      message: 'Counsellor onboarded',
      data: { counsellor: { id: user._id, name: user.name, email: user.email, status: 'active', activeCases: 0, totalCases: 0, createdAt: user.createdAt } },
    });
  } catch (error) {
    next(error);
  }
};

const deleteCounsellor = async (req, res, next) => {
  try {
    const user = await User.findById(req.params.id);
    if (!user || user.role !== 'counsellor') {
      return res.status(404).json({ success: false, message: 'Counsellor not found', errorCode: 'NOT_FOUND' });
    }
    // Unassign their active cases back to the triage queue
    await Case.updateMany(
      { assignedCounsellor: user._id, status: { $in: ACTIVE_STATUSES } },
      { $set: { assignedCounsellor: null } }
    );
    await User.findByIdAndDelete(user._id);

    await AuditLog.create({
      actorId: req.user._id,
      action: 'user_deleted',
      resourceType: 'user',
      resourceId: user._id,
      metadata: { role: 'counsellor', email: user.email, name: user.name },
      ipAddress: req.ip,
      userAgent: req.get('user-agent'),
    });

    res.json({ success: true, message: 'Counsellor deleted' });
  } catch (error) {
    next(error);
  }
};

// ---- Reporter directory ----
const getReporters = async (req, res, next) => {
  try {
    const reporters = await User.find({ role: 'reporter' }).sort({ createdAt: -1 }).lean();
    const result = await Promise.all(
      reporters.map(async (u) => {
        const reports = await Report.find({ reporterId: u._id }).select('_id createdAt').lean();
        const reportIds = reports.map((r) => r._id);
        const cases = reportIds.length
          ? await Case.find({ reportId: { $in: reportIds } }).select('status').lean()
          : [];
        const activeReports = cases.filter((c) => ACTIVE_STATUSES.includes(c.status)).length;
        const lastReportAt = reports.reduce((m, r) => (r.createdAt > m ? r.createdAt : m), null);
        return {
          id: u._id,
          name: u.name,
          email: u.email,
          status: u.isActive ? 'active' : 'inactive',
          totalReports: reports.length,
          activeReports,
          lastReportAt,
          createdAt: u.createdAt,
        };
      })
    );
    res.json({ success: true, data: { reporters: result } });
  } catch (error) {
    next(error);
  }
};

const getReporterReports = async (req, res, next) => {
  try {
    const reporter = await User.findById(req.params.id);
    if (!reporter || reporter.role !== 'reporter') {
      return res.status(404).json({ success: false, message: 'Reporter not found', errorCode: 'NOT_FOUND' });
    }
    const reports = await Report.find({ reporterId: reporter._id }).sort({ createdAt: -1 }).lean();
    const bundles = await Promise.all(
      reports.map(async (r) => {
        const caseDoc = r.caseId
          ? await Case.findById(r.caseId).populate('assignedCounsellor', 'name email role').lean()
          : null;
        return { report: { ...r, reporterId: reporter }, caseDoc };
      })
    );
    res.json({ success: true, data: { reports: serializeList(bundles) } });
  } catch (error) {
    next(error);
  }
};

const deleteReporter = async (req, res, next) => {
  try {
    const user = await User.findById(req.params.id);
    if (!user || user.role !== 'reporter') {
      return res.status(404).json({ success: false, message: 'Reporter not found', errorCode: 'NOT_FOUND' });
    }
    // Reports keep their reporterName snapshot so history is preserved
    await User.findByIdAndDelete(user._id);

    await AuditLog.create({
      actorId: req.user._id,
      action: 'user_deleted',
      resourceType: 'user',
      resourceId: user._id,
      metadata: { role: 'reporter', email: user.email, name: user.name },
      ipAddress: req.ip,
      userAgent: req.get('user-agent'),
    });

    res.json({ success: true, message: 'Reporter deleted' });
  } catch (error) {
    next(error);
  }
};

// ---- Analytics (frontend chart contract) ----
const getAnalytics = async (req, res, next) => {
  try {
    const [byStatus, byCategory, byPriority, monthlyTrend, counsellorWorkload] = await Promise.all([
      Case.aggregate([{ $group: { _id: '$status', count: { $sum: 1 } } }]).then((r) =>
        r.map((x) => ({ status: x._id || 'unknown', count: x.count }))
      ),
      Report.aggregate([{ $group: { _id: '$category', count: { $sum: 1 } } }]).then((r) =>
        r.map((x) => ({ category: x._id || 'other', count: x.count }))
      ),
      Case.aggregate([{ $group: { _id: '$priority', count: { $sum: 1 } } }]).then((r) =>
        r.map((x) => ({ priority: x._id || 'medium', count: x.count }))
      ),
      Report.aggregate([
        {
          $group: {
            _id: { y: { $year: '$createdAt' }, m: { $month: '$createdAt' } },
            count: { $sum: 1 },
          },
        },
        { $sort: { '_id.y': 1, '_id.m': 1 } },
      ]).then((r) =>
        r.map((x) => ({
          month: `${x._id.y}-${String(x._id.m).padStart(2, '0')}`,
          reports: x.count,
        }))
      ),
      Case.aggregate([
        { $match: { assignedCounsellor: { $ne: null } } },
        { $group: { _id: '$assignedCounsellor', count: { $sum: 1 } } },
        {
          $lookup: {
            from: 'users',
            localField: '_id',
            foreignField: '_id',
            as: 'c',
          },
        },
        { $unwind: '$c' },
        { $project: { id: '$_id', name: '$c.name', cases: '$count' } },
        { $sort: { cases: -1 } },
      ]),
    ]);

    res.json({
      success: true,
      data: { byStatus, byCategory, byPriority, monthlyTrend, counsellorWorkload },
    });
  } catch (error) {
    next(error);
  }
};

// ---- Case reports submitted by counsellors (dashboard visibility) ----
const getCaseReports = async (req, res, next) => {
  try {
    const { status } = req.query;
    const query = {};
    if (status === 'finalized' || status === 'draft') query.status = status;

    const reports = await CaseReport.find(query)
      .sort({ updatedAt: -1 })
      .limit(100)
      .populate({
        path: 'caseId',
        populate: [
          { path: 'reportId', select: 'reportNumber title' },
          { path: 'assignedCounsellor', select: 'name' },
        ],
      })
      .populate('submittedBy', 'name')
      .populate('createdBy', 'name')
      .lean();

    const entries = reports
      .filter((r) => r.caseId)
      .map((r) => ({
        id: r._id,
        caseId: r.caseId?._id,
        caseNumber: r.caseId?.caseNumber,
        title: r.caseId?.reportId?.title || '',
        reportNumber: r.caseId?.reportId?.reportNumber || '',
        version: r.version,
        status: r.status,
        counsellor: r.caseId?.assignedCounsellor?.name || r.createdBy?.name || '—',
        submittedBy: r.submittedBy?.name || null,
        submittedAt: r.submittedAt,
        updatedAt: r.updatedAt,
        createdAt: r.createdAt,
      }));

    res.json({ success: true, data: { reports: entries } });
  } catch (error) {
    next(error);
  }
};

// ---- Audit log feed (frontend entries contract) ----
const getAuditLog = async (req, res, next) => {
  try {
    const logs = await AuditLog.find()
      .populate('actorId', 'name role')
      .sort({ timestamp: -1 })
      .limit(500)
      .lean();

    const entries = logs.map((l) => ({
      id: l._id,
      at: l.timestamp || l.createdAt,
      actor: l.actorId?.name || l.metadata?.email || 'System',
      actorRole: l.actorId?.role || '',
      action: l.action,
      caseId: l.resourceType === 'case' ? String(l.resourceId) : null,
      resourceType: l.resourceType,
      details: l.metadata || {},
      success: l.success !== false,
    }));

    res.json({ success: true, data: { entries } });
  } catch (error) {
    next(error);
  }
};

module.exports = {
  getCounsellors,
  createCounsellor,
  deleteCounsellor,
  getReporters,
  getReporterReports,
  deleteReporter,
  getAnalytics,
  getCaseReports,
  getAuditLog,
};
