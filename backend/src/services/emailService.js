const nodemailer = require('nodemailer');

const OTP_EXPIRY_MINUTES = 10;
const OTP_LENGTH = 6;

function getTransporter() {
  const host = process.env.SMTP_HOST;
  const user = process.env.SMTP_USER;
  const pass = process.env.SMTP_PASS;
  if (!host || !user || !pass) return null;
  const secure = process.env.SMTP_SECURE !== 'false';
  const port = process.env.SMTP_PORT || (secure ? 465 : 587);
  return nodemailer.createTransport({
    host,
    port: Number(port),
    secure: !!secure,
    auth: { user, pass },
  });
}

function getFrom() {
  return process.env.SMTP_FROM || process.env.SMTP_USER || 'noreply@split-expense.local';
}

async function sendVerificationEmail(toEmail, code, purpose) {
  const transporter = getTransporter();
  const devMode = process.env.EMAIL_DEV_MODE === 'true';
  if (devMode) {
    console.log(`[EMAIL DEV] To: ${toEmail} | Purpose: ${purpose} | Code: ${code}`);
    return;
  }
  if (!transporter) {
    console.warn('[EMAIL] SMTP not configured (SMTP_HOST/USER/PASS). Set EMAIL_DEV_MODE=true to log codes to console.');
    console.log(`[EMAIL DEV] To: ${toEmail} | Purpose: ${purpose} | Code: ${code}`);
    return;
  }
  const subject =
    purpose === 'register'
      ? 'Verify your email - Split Expense'
      : purpose === 'login'
        ? 'Your login code - Split Expense'
        : 'Reset your password - Split Expense';
  const text = `Your verification code is: ${code}. It is valid for ${OTP_EXPIRY_MINUTES} minutes. If you didn't request this, please ignore this email.`;
  const html = `
    <div style="font-family: sans-serif; max-width: 480px; margin: 0 auto;">
      <h2 style="color: #00a884;">Split Expense</h2>
      <p>Your verification code is:</p>
      <p style="font-size: 24px; font-weight: bold; letter-spacing: 4px;">${code}</p>
      <p style="color: #666;">Valid for ${OTP_EXPIRY_MINUTES} minutes.</p>
      <p style="color: #999; font-size: 12px;">If you didn't request this, please ignore this email.</p>
    </div>
  `;
  await transporter.sendMail({
    from: getFrom(),
    to: toEmail,
    subject,
    text,
    html,
  });
}

function generateCode() {
  return String(Math.floor(100000 + Math.random() * 900000));
}

module.exports = {
  sendVerificationEmail,
  generateCode,
  OTP_EXPIRY_MINUTES,
  OTP_LENGTH,
};
