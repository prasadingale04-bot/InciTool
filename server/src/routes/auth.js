const express = require('express');
const router = express.Router();
const {
  register,
  verifyEmail,
  login,
  forgotPassword,
  resetPassword,
  getProfile,
  updateProfile,
  changePassword,
} = require('../controllers/authController');
const {
  setupTwoFactor,
  verifyTwoFactorSetup,
  verifyTwoFactorLogin,
  disableTwoFactor,
  regenerateBackupCodes,
} = require('../controllers/twoFactorController');
const authenticate = require('../middleware/auth');

router.post('/logout', authenticate, (req, res) => {
  res.json({ success: true, message: 'Logged out successfully' });
});
router.post('/register', register);
router.get('/verify-email', verifyEmail);
router.post('/login', login);
router.post('/forgot-password', forgotPassword);
router.post('/reset-password', resetPassword);
router.get('/profile', authenticate, getProfile);
router.patch('/profile', authenticate, updateProfile);
router.post('/change-password', authenticate, changePassword);

// 2FA routes
router.post('/2fa/setup', authenticate, setupTwoFactor);
router.post('/2fa/verify-setup', authenticate, verifyTwoFactorSetup);
router.post('/2fa/verify-login', verifyTwoFactorLogin);
router.post('/2fa/disable', authenticate, disableTwoFactor);
router.post('/2fa/regenerate-backup-codes', authenticate, regenerateBackupCodes);

module.exports = router;
