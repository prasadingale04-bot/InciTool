const speakeasy = require('speakeasy');
const QRCode = require('qrcode');
const User = require('../models/User');
const { generateToken } = require('../config/jwt');
const AuditLog = require('../models/AuditLog');

const setupTwoFactor = async (req, res, next) => {
  try {
    const user = await User.findById(req.user._id);

    if (user.twoFactorEnabled) {
      return res.status(400).json({
        success: false,
        message: '2FA is already enabled',
        errorCode: '2FA_ALREADY_ENABLED',
      });
    }

    // Generate secret
    const secret = speakeasy.generateSecret({
      name: `InciTool (${user.email})`,
      issuer: process.env.TWO_FACTOR_ISSUER || 'InciTool',
    });

    // Store secret temporarily (not enabled yet)
    user.twoFactorSecret = secret.base32;
    await user.save();

    // Generate QR code
    const qrCodeUrl = await QRCode.toDataURL(secret.otpauth_url);

    res.json({
      success: true,
      message: '2FA setup initiated',
      data: {
        secret: secret.base32,
        qrCode: qrCodeUrl,
      },
    });
  } catch (error) {
    next(error);
  }
};

const verifyTwoFactorSetup = async (req, res, next) => {
  try {
    const { token } = req.body;

    if (!token) {
      return res.status(400).json({
        success: false,
        message: 'Verification token is required',
        errorCode: 'MISSING_TOKEN',
      });
    }

    const user = await User.findById(req.user._id).select('+twoFactorSecret');

    if (!user.twoFactorSecret) {
      return res.status(400).json({
        success: false,
        message: '2FA setup not initiated',
        errorCode: 'SETUP_NOT_INITIATED',
      });
    }

    // Verify token
    const verified = speakeasy.totp.verify({
      secret: user.twoFactorSecret,
      encoding: 'base32',
      token: token,
    });

    if (!verified) {
      return res.status(400).json({
        success: false,
        message: 'Invalid verification token',
        errorCode: 'INVALID_TOKEN',
      });
    }

    // Enable 2FA
    user.twoFactorEnabled = true;
    await user.save();

    // Generate backup codes
    const backupCodes = [];
    for (let i = 0; i < 10; i++) {
      backupCodes.push(speakeasy.generateSecret({ length: 20 }).base32);
    }
    user.backupCodes = backupCodes;
    await user.save();

    // Audit log
    await AuditLog.create({
      actorId: user._id,
      action: '2fa_enabled',
      resourceType: 'user',
      resourceId: user._id,
      ipAddress: req.ip,
      userAgent: req.get('user-agent'),
    });

    res.json({
      success: true,
      message: '2FA enabled successfully',
      data: {
        backupCodes,
      },
    });
  } catch (error) {
    next(error);
  }
};

const verifyTwoFactorLogin = async (req, res, next) => {
  try {
    const { userId, token } = req.body;

    if (!userId || !token) {
      return res.status(400).json({
        success: false,
        message: 'User ID and token are required',
        errorCode: 'MISSING_FIELDS',
      });
    }

    const user = await User.findById(userId).select('+twoFactorSecret +twoFactorEnabled');

    if (!user || !user.twoFactorEnabled) {
      return res.status(400).json({
        success: false,
        message: 'Invalid user or 2FA not enabled',
        errorCode: 'INVALID_USER',
      });
    }

    // Verify TOTP token
    const verified = speakeasy.totp.verify({
      secret: user.twoFactorSecret,
      encoding: 'base32',
      token: token,
    });

    // If TOTP fails, check backup codes
    let backupCodeUsed = false;
    if (!verified && user.backupCodes && user.backupCodes.length > 0) {
      const backupCodeIndex = user.backupCodes.indexOf(token);
      if (backupCodeIndex !== -1) {
        verified = true;
        backupCodeUsed = true;
        // Remove used backup code
        user.backupCodes.splice(backupCodeIndex, 1);
        await user.save();
      }
    }

    if (!verified) {
      // Audit log for failed 2FA
      await AuditLog.create({
        actorId: user._id,
        action: '2fa_verified',
        resourceType: 'user',
        resourceId: user._id,
        ipAddress: req.ip,
        userAgent: req.get('user-agent'),
        success: false,
        errorMessage: 'Invalid 2FA token',
      });

      return res.status(400).json({
        success: false,
        message: 'Invalid verification token',
        errorCode: 'INVALID_TOKEN',
      });
    }

    // Generate JWT token
    const jwtToken = generateToken(user._id);

    // Update last login
    user.lastLogin = new Date();
    await user.save();

    // Audit log for successful 2FA
    await AuditLog.create({
      actorId: user._id,
      action: '2fa_verified',
      resourceType: 'user',
      resourceId: user._id,
      ipAddress: req.ip,
      userAgent: req.get('user-agent'),
      metadata: { backupCodeUsed },
    });

    res.json({
      success: true,
      message: '2FA verification successful',
      data: {
        token: jwtToken,
        user: {
          id: user._id,
          name: user.name,
          email: user.email,
          role: user.role,
          twoFactorEnabled: user.twoFactorEnabled,
        },
      },
    });
  } catch (error) {
    next(error);
  }
};

const disableTwoFactor = async (req, res, next) => {
  try {
    const { password } = req.body;

    if (!password) {
      return res.status(400).json({
        success: false,
        message: 'Password is required to disable 2FA',
        errorCode: 'MISSING_PASSWORD',
      });
    }

    const user = await User.findById(req.user._id).select('+passwordHash');

    const isPasswordValid = await user.comparePassword(password);

    if (!isPasswordValid) {
      return res.status(401).json({
        success: false,
        message: 'Invalid password',
        errorCode: 'INVALID_PASSWORD',
      });
    }

    user.twoFactorEnabled = false;
    user.twoFactorSecret = undefined;
    user.backupCodes = [];
    await user.save();

    // Audit log
    await AuditLog.create({
      actorId: user._id,
      action: '2fa_disabled',
      resourceType: 'user',
      resourceId: user._id,
      ipAddress: req.ip,
      userAgent: req.get('user-agent'),
    });

    res.json({
      success: true,
      message: '2FA disabled successfully',
    });
  } catch (error) {
    next(error);
  }
};

const regenerateBackupCodes = async (req, res, next) => {
  try {
    const { password } = req.body;

    if (!password) {
      return res.status(400).json({
        success: false,
        message: 'Password is required',
        errorCode: 'MISSING_PASSWORD',
      });
    }

    const user = await User.findById(req.user._id).select('+passwordHash');

    const isPasswordValid = await user.comparePassword(password);

    if (!isPasswordValid) {
      return res.status(401).json({
        success: false,
        message: 'Invalid password',
        errorCode: 'INVALID_PASSWORD',
      });
    }

    if (!user.twoFactorEnabled) {
      return res.status(400).json({
        success: false,
        message: '2FA is not enabled',
        errorCode: '2FA_NOT_ENABLED',
      });
    }

    // Generate new backup codes
    const backupCodes = [];
    for (let i = 0; i < 10; i++) {
      backupCodes.push(speakeasy.generateSecret({ length: 20 }).base32);
    }
    user.backupCodes = backupCodes;
    await user.save();

    res.json({
      success: true,
      message: 'Backup codes regenerated',
      data: {
        backupCodes,
      },
    });
  } catch (error) {
    next(error);
  }
};

module.exports = {
  setupTwoFactor,
  verifyTwoFactorSetup,
  verifyTwoFactorLogin,
  disableTwoFactor,
  regenerateBackupCodes,
};
