const { Otp } = require('../models');
const { sendVerificationEmail, generateCode, OTP_EXPIRY_MINUTES } = require('./emailService');

async function createAndSendOtp(email, purpose) {
  const normalizedEmail = String(email).trim().toLowerCase();
  const code = generateCode();
  const expiresAt = new Date(Date.now() + OTP_EXPIRY_MINUTES * 60 * 1000);
  await Otp.destroy({ where: { email: normalizedEmail, purpose } });
  await Otp.create({ email: normalizedEmail, code, purpose, expiresAt });
  await sendVerificationEmail(normalizedEmail, code, purpose);
  return { expiresIn: OTP_EXPIRY_MINUTES * 60 };
}

async function verifyOtp(email, code, purpose) {
  const normalizedEmail = String(email).trim().toLowerCase();
  const otp = await Otp.findOne({
    where: { email: normalizedEmail, purpose, used: false },
    order: [['createdAt', 'DESC']],
  });
  if (!otp) return { valid: false, message: 'Invalid or expired code' };
  if (new Date() > otp.expiresAt) return { valid: false, message: 'Code expired' };
  if (otp.code !== code) return { valid: false, message: 'Invalid code' };
  await otp.update({ used: true });
  return { valid: true };
}

module.exports = { createAndSendOtp, verifyOtp, OTP_EXPIRY_MINUTES };
