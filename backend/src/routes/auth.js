const express = require('express');
const { body, validationResult } = require('express-validator');
const jwt = require('jsonwebtoken');
const bcrypt = require('bcryptjs');
const { User, Otp } = require('../models');
const { createAndSendOtp, verifyOtp } = require('../services/otpService');
const { auth } = require('../middleware/auth');
const multer = require('multer');
const path = require('path');
const fs = require('fs');

const router = express.Router();

const uploadDir = path.join(__dirname, '../../uploads');
if (!fs.existsSync(uploadDir)) fs.mkdirSync(uploadDir, { recursive: true });

const storage = multer.diskStorage({
  destination: (req, file, cb) => cb(null, uploadDir),
  filename: (req, file, cb) => cb(null, `profile_${Date.now()}${path.extname(file.originalname) || '.jpg'}`),
});
const upload = multer({ storage, limits: { fileSize: 5 * 1024 * 1024 } });

function normalizeEmail(email) {
  return String(email).trim().toLowerCase();
}

const emailValid = body('email').trim().notEmpty().withMessage('Email is required').isEmail().withMessage('Invalid email');
const passwordValid = body('password').trim().isLength({ min: 6 }).withMessage('Password must be at least 6 characters');
const nameValid = body('name').trim().notEmpty().withMessage('Name is required').isLength({ max: 100 });
const phoneOptional = body('phone').optional({ values: 'null' }).trim().isLength({ max: 15 });

// Send verification code to email for registration
router.post(
  '/send-otp-register',
  [emailValid],
  async (req, res) => {
    try {
      const errors = validationResult(req);
      if (!errors.isEmpty()) return res.status(400).json({ success: false, errors: errors.array() });
      const email = normalizeEmail(req.body.email);
      const existing = await User.findOne({ where: { email } });
      if (existing) return res.status(400).json({ success: false, message: 'Email already registered.' });
      const result = await createAndSendOtp(email, 'register');
      return res.json({ success: true, message: 'Verification code sent to your email.', ...result });
    } catch (e) {
      return res.status(500).json({ success: false, message: e.message });
    }
  }
);

// Register (verify code from email, then create user)
// Multer must run first so req.body is populated for multipart/form-data
router.post(
  '/register',
  upload.single('profilePhoto'),
  [
    emailValid,
    passwordValid,
    nameValid,
    phoneOptional,
    body('otp').trim().notEmpty().withMessage('Verification code is required').isLength({ min: 6, max: 6 }),
  ],
  async (req, res) => {
    try {
      const errors = validationResult(req);
      if (!errors.isEmpty()) {
        const firstMsg = errors.array()[0]?.msg || 'Validation failed';
        return res.status(400).json({ success: false, message: firstMsg, errors: errors.array() });
      }
      const email = normalizeEmail(req.body.email);
      const { otp, name, phone, password } = req.body;
      const verification = await verifyOtp(email, otp, 'register');
      if (!verification.valid) return res.status(400).json({ success: false, message: verification.message });
      const profilePhoto = req.file ? `/uploads/${req.file.filename}` : null;
      const existing = await User.findOne({ where: { email } });
      if (existing) return res.status(400).json({ success: false, message: 'Email already registered.' });
      const user = await User.create({
        email,
        name,
        phone: phone || null,
        password,
        profilePhoto,
        isVerified: true,
      });
      const token = jwt.sign({ userId: user.id }, process.env.JWT_SECRET || 'secret', { expiresIn: '7d' });
      return res.json({
        success: true,
        token,
        user: { id: user.id, email: user.email, name: user.name, phone: user.phone, profilePhoto: user.profilePhoto },
      });
    } catch (e) {
      return res.status(500).json({ success: false, message: e.message });
    }
  }
);

// Login with email + password
router.post(
  '/login',
  [emailValid, passwordValid],
  async (req, res) => {
    try {
      const errors = validationResult(req);
      if (!errors.isEmpty()) return res.status(400).json({ success: false, message: errors.array()[0]?.msg });
      const email = normalizeEmail(req.body.email);
      const user = await User.findOne({ where: { email } });
      if (!user) return res.status(401).json({ success: false, message: 'Invalid email or password.' });
      const match = await user.comparePassword(req.body.password);
      if (!match) return res.status(401).json({ success: false, message: 'Invalid email or password.' });
      const token = jwt.sign({ userId: user.id }, process.env.JWT_SECRET || 'secret', { expiresIn: '7d' });
      return res.json({
        success: true,
        token,
        user: { id: user.id, email: user.email, name: user.name, phone: user.phone, profilePhoto: user.profilePhoto },
      });
    } catch (e) {
      return res.status(500).json({ success: false, message: e.message });
    }
  }
);

// Send verification code to email for forgot password
router.post(
  '/send-otp-forgot',
  [emailValid],
  async (req, res) => {
    try {
      const errors = validationResult(req);
      if (!errors.isEmpty()) return res.status(400).json({ success: false, errors: errors.array() });
      const email = normalizeEmail(req.body.email);
      const user = await User.findOne({ where: { email } });
      if (!user) return res.status(404).json({ success: false, message: 'Email not registered.' });
      const result = await createAndSendOtp(email, 'forgot_password');
      return res.json({ success: true, message: 'Verification code sent to your email.', ...result });
    } catch (e) {
      return res.status(500).json({ success: false, message: e.message });
    }
  }
);

// Reset password (with code from email)
router.post(
  '/reset-password',
  [emailValid, passwordValid, body('otp').trim().notEmpty().withMessage('Verification code is required')],
  async (req, res) => {
    try {
      const errors = validationResult(req);
      if (!errors.isEmpty()) return res.status(400).json({ success: false, errors: errors.array() });
      const email = normalizeEmail(req.body.email);
      const verification = await verifyOtp(email, req.body.otp, 'forgot_password');
      if (!verification.valid) return res.status(400).json({ success: false, message: verification.message });
      const user = await User.findOne({ where: { email } });
      if (!user) return res.status(404).json({ success: false, message: 'User not found.' });
      user.password = await bcrypt.hash(req.body.password, 10);
      await user.save();
      return res.json({ success: true, message: 'Password reset successfully.' });
    } catch (e) {
      return res.status(500).json({ success: false, message: e.message });
    }
  }
);

// Get current user (protected)
router.get('/me', auth, (req, res) => {
  const u = req.user;
  return res.json({
    success: true,
    user: { id: u.id, email: u.email, name: u.name, phone: u.phone, profilePhoto: u.profilePhoto },
  });
});

module.exports = router;
