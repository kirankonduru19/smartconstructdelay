const crypto = require('crypto');
const jwt = require('jsonwebtoken');
const User = require('../models/User');
const AdminCode = require('../models/AdminCode');
const { sendPasswordResetEmail, sendWelcomeEmail, sendOtpEmail } = require('../services/emailService');
const {
  ADMIN_INVITE_CODE_PATTERN,
  generateAdminInviteCode,
  hashAdminInviteCode,
} = require('../utils/adminInviteCode');
const { allocateAccountCode, MAIN_ADMIN_CODE } = require('../utils/accountCode');
const { writeAuditEvent } = require('../utils/auditLog');

const publicUser = (user) => ({
  _id: user._id,
  name: user.name,
  email: user.email,
  role: user.role,
  scdpCode: user.scdpCode,
  isMainAdmin: Boolean(user.mainRoleManager),
});

const generateToken = (userId) => {
  return jwt.sign({ id: userId }, process.env.JWT_SECRET, {
    expiresIn: process.env.JWT_EXPIRE || '7d',
  });
};

// @desc  Register user
// @route POST /api/auth/register
const register = async (req, res, next) => {
  try {
    const { name, email, password } = req.body;

    const existingUser = await User.findOne({ email });
    if (existingUser) {
      return res.status(409).json({ success: false, message: 'Email is already registered' });
    }

    const user = await User.create({
      name,
      email,
      password,
      scdpCode: await allocateAccountCode(),
    });
    const token = generateToken(user._id);

    res.status(201).json({
      success: true,
      data: {
        token,
        user: publicUser(user),
      },
    });
  } catch (error) {
    next(error);
  }
};

// @desc  Bootstrap the single main admin account
// @route POST /api/auth/register-main-admin
const registerMainAdmin = async (req, res, next) => {
  try {
    const configuredSecret = process.env.MAIN_ADMIN_BOOTSTRAP_SECRET;
    if (!configuredSecret || configuredSecret.length < 32) {
      return res.status(503).json({
        success: false,
        message: 'Main admin setup is not configured. Set a private bootstrap secret of at least 32 characters.',
      });
    }

    const providedHash = crypto.createHash('sha256').update(req.body.bootstrapSecret).digest();
    const configuredHash = crypto.createHash('sha256').update(configuredSecret).digest();
    if (!crypto.timingSafeEqual(providedHash, configuredHash)) {
      return res.status(403).json({ success: false, message: 'Invalid main admin bootstrap secret.' });
    }

    await User.init();
    if (await User.exists({ mainRoleManager: true })) {
      return res.status(409).json({ success: false, message: 'The main admin account has already been created.' });
    }

    const user = await User.create({
      name: req.body.name,
      email: req.body.email,
      password: req.body.password,
      role: 'role_manager',
      mainRoleManager: true,
      scdpCode: MAIN_ADMIN_CODE,
    });
    const token = generateToken(user._id);

    res.status(201).json({
      success: true,
      data: {
        token,
        user: publicUser(user),
      },
    });
  } catch (error) {
    if (error.code === 11000 && error.keyPattern?.mainRoleManager) {
      return res.status(409).json({ success: false, message: 'The main admin account has already been created.' });
    }
    next(error);
  }
};

// @desc  Login user
// @route POST /api/auth/login
const login = async (req, res, next) => {
  try {
    const { email, password } = req.body;

    const user = await User.findOne({ email }).select('+password +mainRoleManager');
    if (!user) {
      await writeAuditEvent(req, {
        eventType: 'login.failed',
        targetEmail: email,
        details: { reason: 'account_not_found' },
      });
      return res.status(401).json({ success: false, message: 'Invalid email or password' });
    }

    const isMatch = await user.matchPassword(password);
    if (!isMatch) {
      await writeAuditEvent(req, {
        eventType: 'login.failed',
        targetUser: user._id,
        targetCode: user.scdpCode,
        targetEmail: user.email,
        details: { reason: 'invalid_password' },
      });
      return res.status(401).json({ success: false, message: 'Invalid email or password' });
    }

    await writeAuditEvent(req, {
      eventType: 'login.success',
      actorUser: user._id,
      actorCode: user.scdpCode,
      actorEmail: user.email,
    });
    const token = generateToken(user._id);

    res.status(200).json({
      success: true,
      data: {
        token,
        user: publicUser(user),
      },
    });
  } catch (error) {
    next(error);
  }
};

// @desc  Get current user
// @route GET /api/auth/me
const getMe = async (req, res, next) => {
  try {
    const user = await User.findById(req.user._id);
    res.status(200).json({
      success: true,
      data: { user: publicUser(user) },
    });
  } catch (error) {
    next(error);
  }
};

// @desc  Forgot password — sends OTP to registered email
// @route POST /api/auth/forgot-password
const forgotPassword = async (req, res, next) => {
  try {
    const { email } = req.body;
    const user = await User.findOne({ email });

    // Always return success to prevent email enumeration
    if (!user) {
      return res.status(200).json({
        success: true,
        message: 'If that email is registered, an OTP has been sent.',
      });
    }

    const otp = user.getOtp();
    await user.save({ validateBeforeSave: false });

    try {
      await sendOtpEmail({ to: user.email, otp, name: user.name });
    } catch (emailError) {
      // In development: log OTP to console so you can test without Resend configured.
      // In production: clear OTP and return error.
      if (process.env.NODE_ENV !== 'production') {
        console.warn('⚠ Email not configured — OTP for testing:', otp);
        console.warn('  User:', user.email);
        console.warn('  Set RESEND_API_KEY in .env to send real emails.');
        // DO NOT clear OTP — let dev test via console
      } else {
        user.otpCode   = undefined;
        user.otpExpire = undefined;
        await user.save({ validateBeforeSave: false });
        console.error('OTP email send error:', emailError.message);
        return res.status(500).json({ success: false, message: 'Email could not be sent. Please try again.' });
      }
    }

    res.status(200).json({
      success: true,
      message: 'If that email is registered, an OTP has been sent.',
    });
  } catch (error) {
    next(error);
  }
};

// @desc  Verify OTP and return a short-lived reset token
// @route POST /api/auth/verify-otp
const verifyOtp = async (req, res, next) => {
  try {
    const { email, otp } = req.body;
    if (!email || !otp) {
      return res.status(400).json({ success: false, message: 'Email and OTP are required.' });
    }

    const hashedOtp = crypto.createHash('sha256').update(otp.toString().trim()).digest('hex');
    const user = await User.findOne({
      email: email.toLowerCase().trim(),
      otpCode:   hashedOtp,
      otpExpire: { $gt: Date.now() },
    }).select('+otpCode +otpExpire');

    if (!user) {
      return res.status(400).json({ success: false, message: 'Invalid or expired OTP.' });
    }

    // OTP verified — issue a short-lived reset token (10 min) and clear OTP
    const resetToken       = user.getResetPasswordToken();
    user.otpCode           = undefined;
    user.otpExpire         = undefined;
    user.resetPasswordExpire = Date.now() + 10 * 60 * 1000; // 10 min
    await user.save({ validateBeforeSave: false });

    res.status(200).json({
      success: true,
      message: 'OTP verified. Proceed to set a new password.',
      data: { resetToken },
    });
  } catch (error) {
    next(error);
  }
};

// @desc  Reset password
// @route POST /api/auth/reset-password
const resetPassword = async (req, res, next) => {
  try {
    const { token, password } = req.body;

    const hashedToken = crypto.createHash('sha256').update(token).digest('hex');
    const user = await User.findOne({
      resetPasswordToken: hashedToken,
      resetPasswordExpire: { $gt: Date.now() },
    }).select('+resetPasswordToken +resetPasswordExpire');

    if (!user) {
      return res.status(400).json({ success: false, message: 'Invalid or expired reset token' });
    }

    user.password = password;
    user.resetPasswordToken = undefined;
    user.resetPasswordExpire = undefined;
    await user.save();

    const jwtToken = generateToken(user._id);

    res.status(200).json({
      success: true,
      message: 'Password reset successful',
      data: { token: jwtToken },
    });
  } catch (error) {
    next(error);
  }
};

// @desc  Register admin using a single-use SCDP invite token
// @route POST /api/auth/register-admin
const registerAdmin = async (req, res, next) => {
  try {
    const { name, email, password, adminCode } = req.body;

    // 1. Validate code format
    const codeUpper = (adminCode || '').toUpperCase().trim();
    if (!ADMIN_INVITE_CODE_PATTERN.test(codeUpper)) {
      return res.status(400).json({ success: false, message: 'Invalid admin invite code format.' });
    }

    const codeHash = hashAdminInviteCode(codeUpper);
    const existing = await User.findOne({ email });
    if (existing) {
      return res.status(409).json({ success: false, message: 'Email is already registered.' });
    }

    // Atomically claim the code so concurrent registrations cannot reuse it.
    const codeDoc = await AdminCode.findOneAndUpdate(
      { code: codeHash, used: false },
      { $set: { used: true, usedAt: new Date() } },
      { new: true }
    );
    if (!codeDoc) {
      const knownCode = await AdminCode.exists({ code: codeHash });
      if (!knownCode) {
        return res.status(400).json({ success: false, message: 'Admin code not recognised.' });
      }
      return res.status(400).json({ success: false, message: 'This admin code has already been used.' });
    }

    let user;
    try {
      user = await User.create({
        name,
        email,
        password,
        role: 'admin',
        scdpCode: await allocateAccountCode(),
      });
      codeDoc.usedBy = user._id;
      await codeDoc.save();
    } catch (error) {
      await AdminCode.updateOne(
        { _id: codeDoc._id, used: true, usedBy: null },
        { $set: { used: false, usedAt: null } }
      );
      throw error;
    }

    // Send welcome email without exposing the consumed invite token.
    try {
      await sendWelcomeEmail({ to: user.email, name: user.name, role: 'admin' });
    } catch (emailErr) {
      console.error('Welcome email failed:', emailErr.message);
    }

    const token = generateToken(user._id);
    res.status(201).json({
      success: true,
      data: {
        token,
        user: publicUser(user),
      },
    });
  } catch (error) {
    next(error);
  }
};

// @desc  Generate admin invite codes (protected — existing admin only)
// @route POST /api/auth/admin-codes
const addAdminCodes = async (req, res, next) => {
  try {
    const { count } = req.body;
    if (!Number.isInteger(count) || count < 1 || count > 9999) {
      return res.status(400).json({ success: false, message: 'Count must be an integer from 1 to 9999.' });
    }

    const codes = Array.from({ length: count }, generateAdminInviteCode);
    await AdminCode.insertMany(
      codes.map((code) => ({
        code: hashAdminInviteCode(code),
        createdBy: req.user.email,
      }))
    );

    res.status(201).json({ success: true, data: { codes } });
  } catch (error) {
    next(error);
  }
};

// @desc  List admin codes (protected — existing admin only)
// @route GET /api/auth/admin-codes
const listAdminCodes = async (req, res, next) => {
  try {
    const codes = await AdminCode.find()
      .sort('-createdAt')
      .select('-code')
      .populate('usedBy', 'name email');
    res.status(200).json({ success: true, data: { codes } });
  } catch (error) {
    next(error);
  }
};

module.exports = { register, registerMainAdmin, login, getMe, forgotPassword, verifyOtp, resetPassword, registerAdmin, addAdminCodes, listAdminCodes };
