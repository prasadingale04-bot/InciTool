const authorizeRole = (...roles) => {
  return (req, res, next) => {
    if (!req.user) {
      return res.status(401).json({
        success: false,
        message: 'Authentication required',
        errorCode: 'AUTH_REQUIRED',
      });
    }

    if (!roles.includes(req.user.role)) {
      return res.status(403).json({
        success: false,
        message: 'Insufficient permissions',
        errorCode: 'INSUFFICIENT_PERMISSIONS',
      });
    }

    next();
  };
};

const authorizeCaseAccess = async (req, res, next) => {
  try {
    const Case = require('../models/Case');
    const Report = require('../models/Report');
    
    const caseId = req.params.id || req.params.caseId;
    const userId = req.user._id;
    const userRole = req.user.role;

    const caseRecord = await Case.findById(caseId).populate('reportId');
    
    if (!caseRecord) {
      return res.status(404).json({
        success: false,
        message: 'Case not found',
        errorCode: 'CASE_NOT_FOUND',
      });
    }

    // Coordinators can access all cases
    if (userRole === 'coordinator') {
      return next();
    }

    // Counsellors can access cases assigned to them
    if (userRole === 'counsellor') {
      if (caseRecord.assignedCounsellor && caseRecord.assignedCounsellor.toString() === userId.toString()) {
        return next();
      }
    }

    // Reporters can access their own cases (if not anonymous)
    if (userRole === 'reporter') {
      if (caseRecord.reportId && caseRecord.reportId.reporterId && 
          caseRecord.reportId.reporterId.toString() === userId.toString()) {
        return next();
      }
    }

    return res.status(403).json({
      success: false,
      message: 'Access denied to this case',
      errorCode: 'ACCESS_DENIED',
    });
  } catch (error) {
    return res.status(500).json({
      success: false,
      message: 'Authorization check failed',
      errorCode: 'AUTHORIZATION_FAILED',
    });
  }
};

module.exports = {
  authorizeRole,
  authorizeCaseAccess,
};
