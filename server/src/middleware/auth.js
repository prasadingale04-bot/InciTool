const { verifyToken } = require('../config/jwt');
const User = require('../models/User');

const authenticate = async (req, res, next) => {
  try {
    const authHeader = req.headers.authorization;
    
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      return res.status(401).json({
        success: false,
        message: 'No token provided',
        errorCode: 'NO_TOKEN',
      });
    }

    const token = authHeader.substring(7);
    const decoded = verifyToken(token);

    if (!decoded) {
      return res.status(401).json({
        success: false,
        message: 'Invalid or expired token',
        errorCode: 'INVALID_TOKEN',
      });
    }

    const user = await User.findById(decoded.userId).select('-passwordHash -twoFactorSecret -backupCodes');
    
    if (!user || !user.isActive) {
      return res.status(401).json({
        success: false,
        message: 'User not found or inactive',
        errorCode: 'USER_NOT_FOUND',
      });
    }

    req.user = user;
    next();
  } catch (error) {
    return res.status(401).json({
      success: false,
      message: 'Authentication failed',
      errorCode: 'AUTH_FAILED',
    });
  }
};

// Like authenticate, but continues without req.user when no/invalid token —
// used for endpoints that support both anonymous and authenticated callers.
const optionalAuth = async (req, res, next) => {
  try {
    const authHeader = req.headers.authorization;
    if (authHeader && authHeader.startsWith('Bearer ')) {
      const token = authHeader.substring(7);
      const decoded = verifyToken(token);
      if (decoded) {
        const user = await User.findById(decoded.userId);
        if (user && user.isActive) req.user = user;
      }
    }
    next();
  } catch (error) {
    next();
  }
};

module.exports = authenticate;
module.exports.optionalAuth = optionalAuth;
