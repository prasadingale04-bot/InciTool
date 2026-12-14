const User = require('../models/User');

const PREFERENCE_KEYS = ['enabled', 'caseUpdates', 'messages', 'assignments', 'managementAlerts'];

const getNotificationPreferences = async (req, res, next) => {
  try {
    const user = await User.findById(req.user._id).select('emailPreferences');
    res.json({
      success: true,
      data: { emailPreferences: user.emailPreferences || {} },
    });
  } catch (error) {
    next(error);
  }
};

const updateNotificationPreferences = async (req, res, next) => {
  try {
    const updates = {};
    for (const key of PREFERENCE_KEYS) {
      if (typeof req.body?.[key] === 'boolean') {
        updates[`emailPreferences.${key}`] = req.body[key];
      }
    }

    if (Object.keys(updates).length === 0) {
      return res.status(400).json({
        success: false,
        message: 'No valid preference fields provided',
        errorCode: 'NO_VALID_FIELDS',
      });
    }

    const user = await User.findByIdAndUpdate(
      req.user._id,
      { $set: updates },
      { new: true, runValidators: true }
    ).select('emailPreferences');

    res.json({
      success: true,
      message: 'Notification preferences updated',
      data: { emailPreferences: user.emailPreferences },
    });
  } catch (error) {
    next(error);
  }
};

module.exports = {
  getNotificationPreferences,
  updateNotificationPreferences,
};
