const crypto = require('crypto');
const Feedback = require('../models/Feedback');
const User = require('../models/User');
const Notification = require('../models/Notification');
const AuditLog = require('../models/AuditLog');
const emailService = require('../services/emailService');

const CATEGORIES = [
  'workplace_environment', 'management_leadership', 'employee_experience',
  'work_culture', 'team_collaboration', 'communication', 'hr_policies',
  'training_development', 'facilities_infrastructure', 'employee_benefits',
  'work_life_balance', 'process_improvement', 'other',
];
const STATUSES = ['received', 'under_review', 'action_required', 'action_taken', 'completed'];

const genId = (prefix) =>
  `${prefix}-${Date.now().toString(36).toUpperCase()}-${crypto.randomBytes(2).toString('hex').toUpperCase()}`;

const idOf = (v) => {
  if (!v) return null;
  if (typeof v === 'object') {
    if (v._id) return v._id.toString();
    const s = v.toString();
    return /^[a-f0-9]{24}$/i.test(s) ? s : null;
  }
  return v.toString();
};

const audit = (user, action, resourceId, metadata = {}) =>
  AuditLog.create({
    actorId: user?._id || null,
    action,
    resourceType: 'feedback',
    resourceId,
    metadata,
  }).catch(() => {});

// ---- Serializers ----

// Employee-facing — never includes internalRemarks
const serializeForEmployee = (f, viewer) => ({
  _id: f._id,
  feedbackId: f.feedbackId,
  title: f.title,
  category: f.category,
  description: f.description,
  department: f.department,
  relatedArea: f.relatedArea,
  submissionType: f.submissionType,
  status: f.status,
  attachments: f.attachments || [],
  responses: (f.responses || []).map((r) => ({
    message: r.message,
    actionTaken: r.actionTaken,
    respondedAt: r.respondedAt,
    respondedBy: r.respondedBy?.name || 'Management',
  })),
  history: f.history || [],
  createdAt: f.createdAt,
  updatedAt: f.updatedAt,
});

// Admin-facing — includes everything EXCEPT anonymous identity
const serializeForAdmin = (f) => ({
  _id: f._id,
  feedbackId: f.feedbackId,
  title: f.title,
  category: f.category,
  description: f.description,
  department: f.department,
  relatedArea: f.relatedArea,
  submissionType: f.submissionType,
  // Anonymous submissions never expose who sent them
  submitter: f.submissionType === 'anonymous'
    ? null
    : (f.submitterId ? { id: f.submitterId._id || f.submitterId, name: f.submitterId.name || null, email: f.submitterId.email || null } : null),
  status: f.status,
  attachments: f.attachments || [],
  responses: (f.responses || []).map((r) => ({
    message: r.message,
    actionTaken: r.actionTaken,
    respondedAt: r.respondedAt,
    respondedBy: r.respondedBy?.name || 'Management',
  })),
  internalRemarks: f.internalRemarks || [],
  history: f.history || [],
  createdAt: f.createdAt,
  updatedAt: f.updatedAt,
});

// Public tracking view — status + employee-visible responses only
const serializeForTracking = (f) => ({
  feedbackId: f.feedbackId,
  title: f.title,
  category: f.category,
  status: f.status,
  responses: (f.responses || []).map((r) => ({
    message: r.message,
    actionTaken: r.actionTaken,
    respondedAt: r.respondedAt,
  })),
  createdAt: f.createdAt,
  updatedAt: f.updatedAt,
});

const pushHistory = (f, action, actorId, note = '') => {
  f.history.push({ action, actorId: actorId || null, note, at: new Date() });
};

const notifyCoordinators = async (title, message) => {
  const coordinators = await User.find({ role: 'coordinator', isActive: true }).select('_id').lean();
  if (coordinators.length) {
    await Notification.insertMany(coordinators.map((c) => ({
      userId: c._id,
      type: 'system_event',
      title,
      message,
    })));
  }
};

// ===========================================================================
// EMPLOYEE endpoints
// ===========================================================================

const createFeedback = async (req, res, next) => {
  try {
    const { title, category, description, department, relatedArea, submissionType, attachments } = req.body || {};

    if (!title?.trim() || !description?.trim()) {
      return res.status(400).json({ success: false, message: 'Title and description are required', errorCode: 'MISSING_FIELDS' });
    }
    if (!CATEGORIES.includes(category)) {
      return res.status(400).json({ success: false, message: 'Please select a valid feedback category', errorCode: 'INVALID_CATEGORY' });
    }
    const type = submissionType === 'anonymous' ? 'anonymous' : 'identified';

    const feedback = await Feedback.create({
      feedbackId: genId('FDB'),
      title: title.trim(),
      category,
      description: description.trim(),
      department: (department || '').trim(),
      relatedArea: (relatedArea || '').trim(),
      submissionType: type,
      submitterId: req.user._id,
      trackingToken: type === 'anonymous' ? crypto.randomBytes(24).toString('hex') : undefined,
      attachments: Array.isArray(attachments)
        ? attachments.slice(0, 5).map((a) => ({
            name: String(a.name || 'file').slice(0, 200),
            size: Number(a.size) || 0,
            mimeType: String(a.mimeType || '').slice(0, 100),
          }))
        : [],
      history: [{ action: 'submitted', actorId: req.user._id, at: new Date() }],
    });

    // Confirmation to the employee (no sensitive content echoed back)
    emailService.notifyUser(req.user, 'feedback_submitted', {
      name: req.user.name,
      feedbackId: feedback.feedbackId,
    }).catch(() => {});

    // Alert coordinators (generic — no description)
    notifyCoordinators('New Employee Feedback', `Feedback ${feedback.feedbackId} (${category.replace(/_/g, ' ')}) was submitted`).catch(() => {});

    audit(req.user, 'feedback_submitted', feedback._id, { feedbackId: feedback.feedbackId, type });

    const data = serializeForEmployee(feedback, req.user);
    // Give the employee their tracking token once for anonymous tracking
    if (type === 'anonymous') data.trackingToken = feedback.trackingToken;
    res.status(201).json({ success: true, data: { feedback: data } });
  } catch (error) {
    next(error);
  }
};

const getMyFeedback = async (req, res, next) => {
  try {
    const items = await Feedback.find({ submitterId: req.user._id })
      .sort({ createdAt: -1 })
      .limit(200)
      .lean();
    res.json({ success: true, data: { feedback: items.map((f) => serializeForEmployee(f, req.user)) } });
  } catch (error) {
    next(error);
  }
};

const getMyFeedbackDetail = async (req, res, next) => {
  try {
    const feedback = await Feedback.findOne({ _id: req.params.id, submitterId: req.user._id }).lean();
    if (!feedback) return res.status(404).json({ success: false, message: 'Feedback not found' });
    audit(req.user, 'feedback_viewed', feedback._id, { feedbackId: feedback.feedbackId });
    res.json({ success: true, data: { feedback: serializeForEmployee(feedback, req.user) } });
  } catch (error) {
    next(error);
  }
};

// Public tracking for anonymous feedback — token is the secret
const trackFeedback = async (req, res, next) => {
  try {
    const feedback = await Feedback.findOne({ trackingToken: req.params.token }).lean();
    if (!feedback) return res.status(404).json({ success: false, message: 'Feedback not found' });
    res.json({ success: true, data: { feedback: serializeForTracking(feedback) } });
  } catch (error) {
    next(error);
  }
};

// ===========================================================================
// ADMIN (coordinator) endpoints
// ===========================================================================

const getAdminFeedback = async (req, res, next) => {
  try {
    const { status, category, department, q } = req.query;
    const query = {};
    if (status && STATUSES.includes(status)) query.status = status;
    if (category && CATEGORIES.includes(category)) query.category = category;
    if (department) query.department = new RegExp(`^${department.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}$`, 'i');
    if (q) {
      query.$or = [
        { feedbackId: new RegExp(q.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'i') },
        { title: new RegExp(q.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'i') },
      ];
    }
    const items = await Feedback.find(query)
      .populate('submitterId', 'name email')
      .populate('responses.respondedBy', 'name')
      .populate('internalRemarks.authorId', 'name')
      .sort({ createdAt: -1 })
      .limit(500)
      .lean();
    res.json({ success: true, data: { feedback: items.map(serializeForAdmin) } });
  } catch (error) {
    next(error);
  }
};

const getAdminFeedbackDetail = async (req, res, next) => {
  try {
    const feedback = await Feedback.findOne({
      $or: [{ _id: /^[a-f0-9]{24}$/i.test(req.params.id) ? req.params.id : null }, { feedbackId: req.params.id }],
    })
      .populate('submitterId', 'name email')
      .populate('responses.respondedBy', 'name')
      .populate('internalRemarks.authorId', 'name')
      .lean();
    if (!feedback) return res.status(404).json({ success: false, message: 'Feedback not found' });
    audit(req.user, 'feedback_viewed', feedback._id, { feedbackId: feedback.feedbackId, admin: true });
    res.json({ success: true, data: { feedback: serializeForAdmin(feedback) } });
  } catch (error) {
    next(error);
  }
};

const updateAdminFeedback = async (req, res, next) => {
  try {
    const feedback = await Feedback.findOne({
      $or: [{ _id: /^[a-f0-9]{24}$/i.test(req.params.id) ? req.params.id : null }, { feedbackId: req.params.id }],
    });
    if (!feedback) return res.status(404).json({ success: false, message: 'Feedback not found' });

    const { status, internalRemark, responseMessage, actionTaken } = req.body || {};
    const changes = [];

    if (status && STATUSES.includes(status) && status !== feedback.status) {
      feedback.status = status;
      pushHistory(feedback, `status_${status}`, req.user._id);
      changes.push(`status → ${status}`);
    }
    if (internalRemark?.trim()) {
      feedback.internalRemarks.push({ remark: internalRemark.trim(), authorId: req.user._id });
      changes.push('internal remark added');
    }
    if (responseMessage?.trim()) {
      feedback.responses.push({
        message: responseMessage.trim(),
        actionTaken: (actionTaken || '').trim(),
        respondedBy: req.user._id,
      });
      pushHistory(feedback, 'response_added', req.user._id);
      changes.push('response sent');

      // Notify the employee — only if identified (anonymous can't be notified)
      if (feedback.submissionType === 'identified' && feedback.submitterId) {
        const employee = await User.findById(feedback.submitterId).select('name email emailPreferences').lean();
        if (employee) {
          await Notification.create({
            userId: employee._id,
            type: 'system_event',
            title: 'Feedback Response',
            message: `Management responded to your feedback ${feedback.feedbackId}`,
          });
          emailService.notifyUser(employee, 'feedback_response', {
            name: employee.name,
            feedbackId: feedback.feedbackId,
          }).catch(() => {});
        }
      }
    }

    if (changes.length) {
      await feedback.save();
      audit(req.user, 'feedback_updated', feedback._id, { feedbackId: feedback.feedbackId, changes });
    }

    // Status-change notification to identified employees
    if (status && STATUSES.includes(status) && feedback.submissionType === 'identified' && feedback.submitterId) {
      const typeMap = {
        under_review: 'feedback_under_review',
        action_required: 'feedback_action_required',
        action_taken: 'feedback_action_taken',
        completed: 'feedback_completed',
      };
      const employee = await User.findById(feedback.submitterId).select('name email emailPreferences').lean();
      if (employee && typeMap[status]) {
        await Notification.create({
          userId: employee._id,
          type: 'system_event',
          title: 'Feedback Update',
          message: `Your feedback ${feedback.feedbackId} is now ${status.replace(/_/g, ' ')}`,
        });
        emailService.notifyUser(employee, typeMap[status], {
          name: employee.name,
          feedbackId: feedback.feedbackId,
        }).catch(() => {});
      }
    }

    const fresh = await Feedback.findById(feedback._id)
      .populate('submitterId', 'name email')
      .populate('responses.respondedBy', 'name')
      .populate('internalRemarks.authorId', 'name')
      .lean();
    res.json({ success: true, data: { feedback: serializeForAdmin(fresh) } });
  } catch (error) {
    next(error);
  }
};

const deleteAdminFeedback = async (req, res, next) => {
  try {
    const feedback = await Feedback.findOne({
      $or: [{ _id: /^[a-f0-9]{24}$/i.test(req.params.id) ? req.params.id : null }, { feedbackId: req.params.id }],
    });
    if (!feedback) return res.status(404).json({ success: false, message: 'Feedback not found' });
    await Feedback.findByIdAndDelete(feedback._id);
    audit(req.user, 'feedback_deleted', feedback._id, { feedbackId: feedback.feedbackId });
    res.json({ success: true, message: 'Feedback deleted' });
  } catch (error) {
    next(error);
  }
};

// ===========================================================================
// ADMIN analytics — aggregated only, no anonymous identities
// ===========================================================================

const getAdminAnalytics = async (req, res, next) => {
  try {
    const [total, byType, byStatus, byCategory, byDepartment, monthly, underReview, completed, topAreas] = await Promise.all([
      Feedback.countDocuments(),
      Feedback.aggregate([{ $group: { _id: '$submissionType', count: { $sum: 1 } } }]),
      Feedback.aggregate([{ $group: { _id: '$status', count: { $sum: 1 } } }]),
      Feedback.aggregate([
        { $match: { category: { $ne: '' } } },
        { $group: { _id: '$category', count: { $sum: 1 } } },
        { $sort: { count: -1 } },
      ]),
      Feedback.aggregate([
        { $match: { department: { $ne: '' } } },
        { $group: { _id: '$department', count: { $sum: 1 } } },
        { $sort: { count: -1 } },
        { $limit: 10 },
      ]),
      Feedback.aggregate([
        { $group: { _id: { y: { $year: '$createdAt' }, m: { $month: '$createdAt' } }, count: { $sum: 1 } } },
        { $sort: { '_id.y': 1, '_id.m': 1 } },
      ]),
      Feedback.countDocuments({ status: 'under_review' }),
      Feedback.countDocuments({ status: 'completed' }),
      Feedback.aggregate([
        { $match: { relatedArea: { $ne: '' } } },
        { $group: { _id: '$relatedArea', count: { $sum: 1 } } },
        { $sort: { count: -1 } },
        { $limit: 10 },
      ]),
    ]);

    res.json({
      success: true,
      data: {
        summary: {
          total,
          identified: byType.find((t) => t._id === 'identified')?.count || 0,
          anonymous: byType.find((t) => t._id === 'anonymous')?.count || 0,
          underReview,
          completed,
        },
        byStatus: byStatus.map((s) => ({ status: s._id, count: s.count })),
        byCategory: byCategory.map((c) => ({ category: c._id, count: c.count })),
        byDepartment: byDepartment.map((d) => ({ department: d._id, count: d.count })),
        monthlyTrend: monthly.map((x) => ({ month: `${x._id.y}-${String(x._id.m).padStart(2, '0')}`, count: x.count })),
        topAreas: topAreas.map((a) => ({ area: a._id, count: a.count })),
      },
    });
  } catch (error) {
    next(error);
  }
};

module.exports = {
  createFeedback,
  getMyFeedback,
  getMyFeedbackDetail,
  trackFeedback,
  getAdminFeedback,
  getAdminFeedbackDetail,
  updateAdminFeedback,
  deleteAdminFeedback,
  getAdminAnalytics,
};
