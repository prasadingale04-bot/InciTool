const Report = require('../models/Report');
const Case = require('../models/Case');
const User = require('../models/User');
const Message = require('../models/Message');
const Notification = require('../models/Notification');
const AuditLog = require('../models/AuditLog');

const ACTIVE_CASE_STATUSES = ['submitted', 'under_review', 'active', 'assigned', 'investigation_in_progress', 'awaiting_information'];

const getReporterSummary = async (req, res, next) => {
  try {
    const userId = req.user._id;

    const reports = await Report.find({ reporterId: userId }).sort({ createdAt: -1 }).lean();
    const reportIds = reports.map((r) => r._id);
    const cases = reportIds.length
      ? await Case.find({ reportId: { $in: reportIds } }).select('reportId status').lean()
      : [];

    const totalReports = reports.length;
    const activeCases = cases.filter((c) => ACTIVE_CASE_STATUSES.includes(c.status)).length;
    const unreadMessages = await Message.countDocuments({ receiverId: userId, readAt: null });
    const unreadNotifications = await Notification.countDocuments({ userId, isRead: false });

    // Serialize the 5 most recent reports into frontend case-shaped entries
    const { serializeList } = require('../utils/frontendSerializer');
    const recentBundles = await Promise.all(
      reports.slice(0, 5).map(async (r) => {
        const caseDoc = r.caseId
          ? await Case.findById(r.caseId).populate('assignedCounsellor', 'name email role').lean()
          : null;
        return {
          report: { ...r, reporterId: { _id: userId, name: req.user.name, email: req.user.email, role: 'reporter' } },
          caseDoc,
        };
      })
    );

    res.json({
      success: true,
      data: {
        summary: { totalReports, activeCases, unreadMessages, unreadNotifications },
        recentReports: serializeList(recentBundles),
      },
    });
  } catch (error) {
    next(error);
  }
};

const getCounsellorSummary = async (req, res, next) => {
  try {
    const userId = req.user._id;

    const assignedCases = await Case.countDocuments({ assignedCounsellor: userId });
    const activeCases = await Case.countDocuments({ assignedCounsellor: userId, status: { $in: ACTIVE_CASE_STATUSES } });
    const pendingReview = await Report.countDocuments({ status: 'submitted' });
    const monthStart = new Date();
    monthStart.setDate(1);
    monthStart.setHours(0, 0, 0, 0);
    const resolvedThisMonth = await Case.countDocuments({
      assignedCounsellor: userId,
      status: 'resolved',
      updatedAt: { $gte: monthStart },
    });
    const unreadMessages = await Message.countDocuments({ receiverId: userId, readAt: null });
    const unreadNotifications = await Notification.countDocuments({ userId, isRead: false });

    const cases = await Case.find({ assignedCounsellor: userId })
      .populate('reportId')
      .populate('assignedCounsellor', 'name email role')
      .sort({ updatedAt: -1 })
      .limit(5)
      .lean();

    const reportIds = cases.map((c) => c.reportId?._id || c.reportId).filter(Boolean);
    const reporters = await User.find({ _id: { $in: cases.map((c) => c.reportId?.reporterId).filter(Boolean) } })
      .select('name email role').lean();
    const reporterById = new Map(reporters.map((u) => [u._id.toString(), u]));
    const bundles = cases.map((c) => {
      const report = c.reportId && typeof c.reportId === 'object' ? { ...c.reportId } : null;
      if (report?.reporterId && !report.reporterId.name) {
        report.reporterId = reporterById.get(report.reporterId.toString()) || report.reporterId;
      }
      return { report, caseDoc: c };
    });

    const { serializeList } = require('../utils/frontendSerializer');

    res.json({
      success: true,
      data: {
        summary: {
          assignedCases,
          activeCases,
          pendingReview,
          resolvedThisMonth,
          unreadMessages,
          unreadNotifications,
        },
        recentCases: serializeList(bundles),
      },
    });
  } catch (error) {
    next(error);
  }
};

const getCoordinatorSummary = async (req, res, next) => {
  try {
    const [totalReports, activeCases, closedCases, counsellorCount, anonymousReports, highPriority, byStatusAgg, workloadAgg, recentAudit] = await Promise.all([
      Report.countDocuments(),
      Case.countDocuments({ status: { $in: ACTIVE_CASE_STATUSES } }),
      Case.countDocuments({ status: 'closed' }),
      User.countDocuments({ role: 'counsellor' }),
      Report.countDocuments({ anonymous: true }),
      Case.countDocuments({ priority: { $in: ['high', 'critical'] } }),
      Case.aggregate([{ $group: { _id: '$status', count: { $sum: 1 } } }]),
      Case.aggregate([
        { $match: { assignedCounsellor: { $ne: null }, status: { $in: ACTIVE_CASE_STATUSES } } },
        { $group: { _id: '$assignedCounsellor', count: { $sum: 1 } } },
        { $lookup: { from: 'users', localField: '_id', foreignField: '_id', as: 'u' } },
        { $unwind: '$u' },
        { $project: { id: '$_id', name: '$u.name', activeCases: '$count' } },
        { $sort: { activeCases: -1 } },
      ]),
      AuditLog.find().populate('actorId', 'name').sort({ timestamp: -1 }).limit(10).lean(),
    ]);

    res.json({
      success: true,
      data: {
        summary: {
          totalReports,
          activeCases,
          closedCases,
          counsellors: counsellorCount,
          anonymousReports,
          highPriority,
        },
        byStatus: byStatusAgg.map((x) => ({ status: x._id || 'unknown', count: x.count })),
        counsellorWorkload: workloadAgg,
        recentAudit: recentAudit.map((a) => ({
          id: a._id,
          action: a.action,
          actor: a.actorId?.name || 'System',
          at: a.timestamp || a.createdAt,
        })),
      },
    });
  } catch (error) {
    next(error);
  }
};

const getAnalytics = async (req, res, next) => {
  try {
    const { startDate, endDate, status, category, priority } = req.query;

    let matchQuery = {};
    
    if (startDate || endDate) {
      matchQuery.createdAt = {};
      if (startDate) matchQuery.createdAt.$gte = new Date(startDate);
      if (endDate) matchQuery.createdAt.$lte = new Date(endDate);
    }

    if (status) matchQuery.status = status;
    if (priority) matchQuery.priority = priority;

    // Case trends over time
    const caseTrends = await Case.aggregate([
      { $match: matchQuery },
      {
        $group: {
          _id: {
            year: { $year: '$createdAt' },
            month: { $month: '$createdAt' },
          },
          count: { $sum: 1 },
        },
      },
      { $sort: { '_id.year': 1, '_id.month': 1 } },
    ]);

    // Category distribution
    const categoryDistribution = await Report.aggregate([
      { $lookup: { from: 'cases', localField: '_id', foreignField: 'reportId', as: 'case' } },
      { $match: { case: { $ne: [] } } },
      { $group: { _id: '$category', count: { $sum: 1 } } },
    ]);

    // Priority distribution
    const priorityDistribution = await Case.aggregate([
      { $match: matchQuery },
      { $group: { _id: '$priority', count: { $sum: 1 } } },
    ]);

    // Resolution time (average)
    const resolutionStats = await Case.aggregate([
      { $match: { status: 'closed', closedAt: { $ne: null } } },
      {
        $project: {
          resolutionDays: {
            $divide: [
              { $subtract: ['$closedAt', '$createdAt'] },
              1000 * 60 * 60 * 24,
            ],
          },
        },
      },
      {
        $group: {
          _id: null,
          avgResolutionDays: { $avg: '$resolutionDays' },
          minResolutionDays: { $min: '$resolutionDays' },
          maxResolutionDays: { $max: '$resolutionDays' },
        },
      },
    ]);

    res.json({
      success: true,
      data: {
        caseTrends,
        categoryDistribution,
        priorityDistribution,
        resolutionStats: resolutionStats[0] || null,
      },
    });
  } catch (error) {
    next(error);
  }
};

module.exports = {
  getReporterSummary,
  getCounsellorSummary,
  getCoordinatorSummary,
  getAnalytics,
};
