import jwt from 'jsonwebtoken';
import bcrypt from 'bcryptjs';
import otplib from 'otplib';
import qrcode from 'qrcode';
import { prisma } from '../config/db.js';
import config from '../config/index.js';
import { signAccessToken, signRefreshToken } from '../middleware/auth.js';
import { sendOtpViaWhatsApp, sendOtpViaEmail, sendWhatsApp, sendEmail, getDeliveryMethod } from '../services/notificationService.js';

const authenticator = otplib.authenticator;

const RECOVERY_JWT_SECRET = (config.jwtPrivateKey || config.jwtPublicKey || 'lms-recovery-secret') + '-recovery';

function generateOtpCode() {
  return String(Math.floor(100000 + Math.random() * 900000));
}

function generateRecoveryToken(userId) {
  return jwt.sign({ id: userId, purpose: 'password-recovery' }, RECOVERY_JWT_SECRET, { expiresIn: '10m' });
}

const generateTokens = async (userId) => {
  const user = await prisma.user.findUnique({ where: { id: userId }, select: { tokenVersion: true, role: true } });
  const version = user ? user.tokenVersion : 0;
  const role = user ? user.role : 'unknown';
  const accessToken = signAccessToken({ id: userId, role, tv: version });
  const refreshToken = signRefreshToken({ id: userId, role, tv: version });
  return { accessToken, refreshToken };
};

export const register = async (req, res) => {
  try {
    const { name, email, password, role, linkedinUrl } = req.body;
    const targetRole = role?.toLowerCase() || 'intern';
    const exists = await prisma.user.findFirst({ where: { email, role: targetRole } });
    if (exists) return res.status(400).json({ message: 'Email already registered for this role' });
    const hashedPassword = await bcrypt.hash(password, 12);
    const user = await prisma.user.create({
      data: { name, email, password: hashedPassword, role: role?.toLowerCase() || 'intern', linkedinUrl },
    });
    const tokens = await generateTokens(user.id);
    const { password: _, ...userData } = user;
    res.status(201).json({ user: userData, ...tokens });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

export const login = async (req, res) => {
  try {
    const { email, password, role } = req.body;
    if (!role) return res.status(400).json({ message: 'Role is required' });
    const user = await prisma.user.findFirst({ where: { email, role } });
    if (!user) return res.status(400).json({ message: 'Invalid credentials' });
    const isMatch = await bcrypt.compare(password, user.password);
    if (!isMatch) return res.status(400).json({ message: 'Invalid credentials' });
    const tokens = await generateTokens(user.id);
    const { password: _, ...userData } = user;
    res.json({ user: userData, ...tokens });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

export const loginWithId = async (req, res) => {
  try {
    const { identifier, password, expectedRole } = req.body;
    if (!identifier || !password) {
      return res.status(400).json({ message: 'User ID and password are required' });
    }

    const user = await prisma.user.findFirst({
      where: {
        role: expectedRole,
        OR: [
          { applicantId: identifier },
          { staffId: identifier },
        ],
      },
    });

    if (!user) {
      await logAudit(null, 'LOGIN_FAILED', { identifier, reason: 'user_not_found' }, req, 'FAILED');
      return res.status(400).json({ message: 'Invalid credentials' });
    }

    if (user.status === 'inactive') {
      await logAudit(user.id, 'LOGIN_FAILED', { identifier, reason: 'account_inactive' }, req, 'FAILED');
      return res.status(400).json({ message: 'Account is inactive. Contact administrator.' });
    }

    const isValid = await bcrypt.compare(password, user.password);
    if (!isValid) {
      await logAudit(user.id, 'LOGIN_FAILED', { identifier, reason: 'invalid_password' }, req, 'FAILED');
      return res.status(400).json({ message: 'Invalid credentials' });
    }

    await logAudit(user.id, 'LOGIN_SUCCESS', { identifier }, req, 'SUCCESS');

    const tokens = await generateTokens(user.id);
    const { password: _, ...userData } = user;
    res.json({ user: userData, ...tokens });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

export const assignPassword = async (req, res) => {
  try {
    const { email, password, staffId, applicantId, name, role } = req.body;
    if (!email || !password) {
      return res.status(400).json({ message: 'Email and password are required' });
    }
    if (!role) {
      return res.status(400).json({ message: 'Role is required' });
    }

    const hashedPassword = await bcrypt.hash(password, 12);
    const data = { password: hashedPassword, role };
    if (staffId) data.staffId = staffId;
    if (applicantId) data.applicantId = applicantId;
    if (name) data.name = name;
    if (email) data.email = email;

    let user;

    // Role-isolated lookup: search within the correct role only
    if (staffId) {
      user = await prisma.user.findFirst({ where: { staffId, role } });
    }
    if (!user && applicantId) {
      user = await prisma.user.findFirst({ where: { applicantId, role } });
    }
    if (!user) {
      user = await prisma.user.findFirst({ where: { email, role } });
    }

    if (!user) {
      data.email = email;
      data.name = name || email.split('@')[0];
      data.password = hashedPassword;
      data.role = role;
      user = await prisma.user.create({ data });
    } else {
      await prisma.user.update({ where: { id: user.id }, data });
    }

    await logAudit(user.id, 'PASSWORD_ASSIGNED', { email, staffId, applicantId, role }, req, 'SUCCESS');

    res.json({ success: true, message: 'Password assigned successfully' });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

export const adminAssignPassword = async (req, res) => {
  try {
    const { userId, newPassword, role } = req.body;
    if (!userId || !newPassword) {
      return res.status(400).json({ message: 'User ID and new password are required' });
    }

    if (newPassword.length < 6) {
      return res.status(400).json({ message: 'Password must be at least 6 characters' });
    }

    let user;
    if (role) {
      user = await prisma.user.findFirst({
        where: { OR: [{ applicantId: userId }, { staffId: userId }], role },
      });
    } else {
      user = await prisma.user.findFirst({ where: { applicantId: userId } });
      if (!user) {
        user = await prisma.user.findFirst({ where: { staffId: userId } });
      }
    }
    if (!user) return res.status(404).json({ message: 'User not found' });

    const hashedPassword = await bcrypt.hash(newPassword, 12);

    await prisma.user.update({
      where: { id: user.id },
      data: {
        password: hashedPassword,
        tokenVersion: { increment: 1 },
      },
    });

    await logAudit(user.id, 'ADMIN_PASSWORD_UPDATE', { adminId: req.body.adminId || req.user?.id, adminName: req.body.adminName || req.user?.name }, req, 'SUCCESS');

    res.json({
      success: true,
      message: 'Password updated successfully. All existing sessions have been invalidated.',
      user: {
        name: user.name,
        email: user.email,
        role: user.role,
        applicantId: user.applicantId,
        staffId: user.staffId,
        phone: user.phone,
      },
    });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

async function logAudit(userId, action, details, req, status) {
  try {
    await prisma.auditLog.create({
      data: {
        userId,
        action,
        details: details || {},
        ipAddress: req?.ip || req?.headers?.['x-forwarded-for'] || null,
        userAgent: req?.headers?.['user-agent'] || null,
        status: status || 'SUCCESS',
      },
    });
  } catch (e) { /* silent */ }
}

export const refresh = async (req, res) => {
  try {
    const { refreshToken } = req.body;
    if (!refreshToken) return res.status(400).json({ message: 'Refresh token required' });
    const decoded = jwt.verify(refreshToken, config.jwtPublicKey, { algorithms: ['RS256', 'HS256'] });
    const user = await prisma.user.findUnique({ where: { id: decoded.id } });
    if (!user) return res.status(401).json({ message: 'User not found' });
    const tokens = await generateTokens(user.id);
    res.json(tokens);
  } catch (error) {
    res.status(401).json({ message: 'Invalid refresh token' });
  }
};

// ── MFA / TOTP ──

export const setupMfa = async (req, res) => {
  try {
    const user = await prisma.user.findUnique({ where: { id: req.user.id } });
    if (user.totpEnabled) {
      return res.status(400).json({ message: 'MFA is already enabled. Disable it first to reconfigure.' });
    }
    const secret = authenticator.generateSecret();
    const otpauth = authenticator.keyuri(user.email, config.mfaIssuer, secret);
    const qrCode = await qrcode.toDataURL(otpauth);
    // Store temporary secret — will be confirmed on first verify
    await prisma.user.update({
      where: { id: user.id },
      data: { totpSecret: secret },
    });
    res.json({
      secret,
      qrCode,
      message: 'Scan the QR code with your authenticator app, then verify with /auth/mfa/verify',
    });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

export const verifyMfaSetup = async (req, res) => {
  try {
    const { token } = req.body;
    if (!token) return res.status(400).json({ message: 'Verification token is required' });
    const user = await prisma.user.findUnique({ where: { id: req.user.id } });
    if (!user.totpSecret) return res.status(400).json({ message: 'MFA not initialized. Call setup first.' });
    const isValid = authenticator.check(token, user.totpSecret);
    if (!isValid) return res.status(400).json({ message: 'Invalid token. Try scanning the QR code again.' });
    await prisma.user.update({
      where: { id: user.id },
      data: { totpEnabled: true },
    });
    res.json({ success: true, message: 'MFA enabled successfully' });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

export const disableMfa = async (req, res) => {
  try {
    const { token } = req.body;
    const user = await prisma.user.findUnique({ where: { id: req.user.id } });
    if (!user.totpEnabled) return res.status(400).json({ message: 'MFA is not enabled' });
    if (token) {
      const isValid = authenticator.check(token, user.totpSecret);
      if (!isValid) return res.status(400).json({ message: 'Invalid token' });
    }
    await prisma.user.update({
      where: { id: user.id },
      data: { totpSecret: null, totpEnabled: false },
    });
    res.json({ success: true, message: 'MFA disabled successfully' });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

export const verifyMfaToken = async (req, res) => {
  try {
    const { token } = req.body;
    if (!token) return res.status(400).json({ message: 'Token is required' });
    const user = await prisma.user.findUnique({ where: { id: req.user.id } });
    if (!user.totpEnabled || !user.totpSecret) {
      return res.status(400).json({ message: 'MFA is not enabled for this user' });
    }
    const isValid = authenticator.check(token, user.totpSecret);
    if (!isValid) return res.status(400).json({ message: 'Invalid MFA token' });
    res.json({ success: true, message: 'MFA token verified' });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

export const getMfaStatus = async (req, res) => {
  try {
    const user = await prisma.user.findUnique({
      where: { id: req.user.id },
      select: { totpEnabled: true },
    });
    res.json({ enabled: user?.totpEnabled || false });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

export const getMe = async (req, res) => {
  try {
    const user = await prisma.user.findUnique({
      where: { id: req.user.id },
    });
    const { password: _, ...userData } = user;
    res.json(userData);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

export const requestOtp = async (req, res) => {
  try {
    const { identifier, role } = req.body;
    if (!identifier) return res.status(400).json({ message: 'User ID is required' });

    const whereClause = { OR: [{ applicantId: identifier }, { staffId: identifier }] };
    if (role) whereClause.role = role;

    const user = await prisma.user.findFirst({ where: whereClause });
    if (!user) return res.status(400).json({ message: 'User not found' });

    const recentCount = await prisma.otp.count({
      where: { userId: user.id, createdAt: { gte: new Date(Date.now() - 10 * 60 * 1000) } },
    });
    if (recentCount >= 3) {
      await logAudit(user.id, 'OTP_REQUEST', { identifier, error: 'rate_limited' }, req, 'FAILURE');
      return res.status(429).json({ message: 'Too many requests. Please try again later.' });
    }

    const method = getDeliveryMethod(user);
    if (!method) {
      return res.status(400).json({ message: 'No contact method found. Please contact your administrator.' });
    }

    await prisma.otp.updateMany({
      where: { userId: user.id, status: 'PENDING' },
      data: { status: 'EXPIRED' },
    });

    const code = generateOtpCode();
    const otp = await prisma.otp.create({
      data: {
        userId: user.id,
        code,
        type: method,
        expiresAt: new Date(Date.now() + 5 * 60 * 1000),
      },
    });

    let sent = false;
    if (method === 'WHATSAPP') {
      sent = await sendOtpViaWhatsApp(user.phone, code);
    } else {
      sent = await sendOtpViaEmail(user.email, code);
    }

    if (!sent) {
      await prisma.otp.update({ where: { id: otp.id }, data: { status: 'EXPIRED' } });
      await logAudit(user.id, 'OTP_REQUEST', { identifier, method, error: 'delivery_failed' }, req, 'FAILURE');
      return res.status(500).json({ message: 'Failed to send verification code. Please try again.' });
    }

    await logAudit(user.id, 'OTP_REQUEST', { identifier, method }, req, 'SUCCESS');
    res.json({
      success: true,
      message: method === 'WHATSAPP'
        ? 'Verification code has been sent to your registered WhatsApp number.'
        : 'Verification code has been sent to your registered email address.',
      method,
    });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

export const verifyOtp = async (req, res) => {
  try {
    const { identifier, code, role } = req.body;
    if (!identifier || !code) return res.status(400).json({ message: 'User ID and code are required' });

    const whereClause = { OR: [{ applicantId: identifier }, { staffId: identifier }] };
    if (role) whereClause.role = role;

    const user = await prisma.user.findFirst({ where: whereClause });
    if (!user) return res.status(400).json({ message: 'User not found' });

    const otp = await prisma.otp.findFirst({
      where: { userId: user.id, status: 'PENDING' },
      orderBy: { createdAt: 'desc' },
    });

    if (!otp) {
      return res.status(400).json({ message: 'No verification code found. Please request a new one.' });
    }

    if (new Date() > otp.expiresAt) {
      await prisma.otp.update({ where: { id: otp.id }, data: { status: 'EXPIRED' } });
      await logAudit(user.id, 'OTP_VERIFY', { identifier, error: 'expired' }, req, 'FAILURE');
      return res.status(400).json({ message: 'Verification code has expired. Please request a new one.' });
    }

    if (otp.attempts >= otp.maxAttempts) {
      await prisma.otp.update({ where: { id: otp.id }, data: { status: 'EXPIRED' } });
      await logAudit(user.id, 'OTP_VERIFY', { identifier, error: 'max_attempts' }, req, 'FAILURE');
      return res.status(400).json({ message: 'Too many failed attempts. Please request a new code.' });
    }

    if (otp.code !== code) {
      await prisma.otp.update({ where: { id: otp.id }, data: { attempts: otp.attempts + 1 } });
      const remaining = otp.maxAttempts - otp.attempts - 1;
      await logAudit(user.id, 'OTP_VERIFY', { identifier, error: 'invalid_code', remaining }, req, 'FAILURE');
      return res.status(400).json({
        message: remaining > 0
          ? `Invalid code. ${remaining} attempt${remaining > 1 ? 's' : ''} remaining.`
          : 'Invalid code. Please request a new one.',
      });
    }

    await prisma.otp.update({ where: { id: otp.id }, data: { status: 'VERIFIED', verifiedAt: new Date() } });

    const recoveryToken = generateRecoveryToken(user.id);
    await logAudit(user.id, 'OTP_VERIFY', { identifier, method: otp.type }, req, 'SUCCESS');

    res.json({ success: true, recoveryToken, message: 'Identity verified. Please set your new password.' });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

export const resetPassword = async (req, res) => {
  try {
    const { recoveryToken, newPassword } = req.body;
    if (!recoveryToken || !newPassword) {
      return res.status(400).json({ message: 'Recovery token and new password are required' });
    }

    if (newPassword.length < 6) {
      return res.status(400).json({ message: 'Password must be at least 6 characters' });
    }

    let decoded;
    try {
      decoded = jwt.verify(recoveryToken, RECOVERY_JWT_SECRET);
    } catch {
      return res.status(400).json({ message: 'Invalid or expired recovery token. Please restart the process.' });
    }
    if (decoded.purpose !== 'password-recovery') {
      return res.status(400).json({ message: 'Invalid recovery token.' });
    }

    const user = await prisma.user.findUnique({ where: { id: decoded.id } });
    if (!user) return res.status(400).json({ message: 'User not found' });

    const hashedPassword = await bcrypt.hash(newPassword, 12);
    await prisma.user.update({
      where: { id: user.id },
      data: { password: hashedPassword },
    });

    await logAudit(user.id, 'PASSWORD_CHANGE', { method: 'recovery' }, req, 'SUCCESS');

    res.json({ success: true, message: 'Your password has been successfully updated. Please log in using your new password.' });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

function buildWelcomeMessage(user, tempPassword, course) {
  const loginUrl = config.clientUrl || 'http://localhost:5173';
  const role = user.role === 'mentor' ? 'Mentor' : 'Intern';
  const userId = user.applicantId || user.staffId || '';
  const text = `Hello ${user.name},

Welcome to our learning platform.

Your account has been successfully created and verified.

Login Details:

Role: ${role}
User ID: ${userId}
Temporary Password: ${tempPassword}
Assigned Course: ${course || 'N/A'}

Login URL: ${loginUrl}

If you have any questions, please contact the administrator.

Best Regards,
Platform Administration Team`;

  const html = `<div style="font-family:sans-serif;max-width:560px;margin:auto;background:#fff;border-radius:16px;overflow:hidden;border:1px solid #e2e8f0">
    <div style="background:linear-gradient(135deg,#2563eb,#06b6d4);padding:32px;text-align:center">
      <h1 style="color:white;margin:0;font-size:24px">Welcome to the Learning Platform</h1>
    </div>
    <div style="padding:32px">
      <p style="color:#475569;font-size:15px;line-height:1.6">Hello <strong>${user.name}</strong>,</p>
      <p style="color:#475569;font-size:15px;line-height:1.6">Welcome to our learning platform. Your account has been successfully created and verified.</p>
      <div style="background:#f8fafc;border-radius:12px;padding:20px;margin:20px 0">
        <table style="width:100%;border-collapse:collapse">
          <tr><td style="padding:6px 0;color:#64748b;font-size:13px">Role</td><td style="padding:6px 0;font-weight:600;color:#1e293b;text-align:right">${role}</td></tr>
          <tr><td style="padding:6px 0;color:#64748b;font-size:13px">User ID</td><td style="padding:6px 0;font-weight:600;color:#1e293b;text-align:right;font-family:monospace">${userId}</td></tr>
          <tr><td style="padding:6px 0;color:#64748b;font-size:13px">Temporary Password</td><td style="padding:6px 0;font-weight:600;color:#1e293b;text-align:right;font-family:monospace">${tempPassword}</td></tr>
          <tr><td style="padding:6px 0;color:#64748b;font-size:13px">Assigned Course</td><td style="padding:6px 0;font-weight:600;color:#1e293b;text-align:right">${course || 'N/A'}</td></tr>
        </table>
      </div>
      <p style="color:#475569;font-size:14px;line-height:1.6">Login URL: <a href="${loginUrl}" style="color:#2563eb">${loginUrl}</a></p>
      <p style="color:#94a3b8;font-size:13px;margin-top:24px">If you have any questions, please contact the administrator.</p>
      <p style="color:#94a3b8;font-size:13px">Best Regards,<br>Platform Administration Team</p>
    </div>
  </div>`;

  return { text, html };
}

export const prepareInvite = async (req, res) => {
  try {
    const { email, name, role, identifier, course, phone, password } = req.body;
    if (!email || !name) return res.status(400).json({ message: 'Email and name are required' });
    if (!password) return res.status(400).json({ message: 'password is required' });

    const targetRole = role || 'intern';
    let user = await prisma.user.findFirst({ where: { email, role: targetRole } });
    if (!user) {
      const hashedPassword = await bcrypt.hash(password, 12);
      const data = { name, email, password: hashedPassword, role: targetRole };
      if (identifier) {
        if (targetRole === 'mentor') data.staffId = identifier;
        else data.applicantId = identifier;
      }
      if (phone) data.phone = phone;
      user = await prisma.user.create({ data });
    }

    const hashedPassword = await bcrypt.hash(password, 12);
    const updateData = { password: hashedPassword };
    if (phone) updateData.phone = phone;
    user = await prisma.user.update({
      where: { id: user.id },
      data: updateData,
    });

    const { text, html } = buildWelcomeMessage(user, password, course);

    await logAudit(user.id, 'INVITE_PREPARED', { role, identifier, course }, req, 'SUCCESS');

    res.json({
      success: true,
      message: 'Invitation prepared successfully',
      userId: identifier || user.applicantId || user.staffId,
      tempPassword: password,
      text,
      html,
    });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

export const deliverInvite = async (req, res) => {
  try {
    const { email, method, password, role } = req.body;
    if (!email || !method) return res.status(400).json({ message: 'Email and method are required' });
    if (!password) return res.status(400).json({ message: 'Password is required' });
    if (!['whatsapp', 'email', 'both'].includes(method)) {
      return res.status(400).json({ message: 'Method must be whatsapp, email, or both' });
    }

    const whereClause = role ? { email, role } : { email };
    const user = await prisma.user.findFirst({ where: whereClause });
    if (!user) return res.status(400).json({ message: 'User not found. Assign password first.' });

    const { text, html } = buildWelcomeMessage(user, password, user.course || '');

    let whatsappSent = false, emailSent = false;
    if (method === 'whatsapp' || method === 'both') {
      if (user.phone) {
        whatsappSent = await sendWhatsApp(user.phone, text);
      }
    }
    if (method === 'email' || method === 'both') {
      emailSent = await sendEmail(email, 'Welcome to the Learning Platform', html);
    }

    await logAudit(user.id, 'INVITE_DELIVERED', { method, whatsappSent, emailSent }, req, 'SUCCESS');

    res.json({
      success: true,
      message: 'Invitation delivered successfully',
      delivery: { whatsapp: whatsappSent, email: emailSent },
    });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

export const changePassword = async (req, res) => {
  try {
    const { currentPassword, newPassword } = req.body;
    if (!currentPassword || !newPassword) {
      return res.status(400).json({ message: 'Current password and new password are required' });
    }

    if (newPassword.length < 6) {
      return res.status(400).json({ message: 'New password must be at least 6 characters' });
    }

    const user = await prisma.user.findUnique({ where: { id: req.user.id } });
    if (!user) return res.status(404).json({ message: 'User not found' });

    const isValid = await bcrypt.compare(currentPassword, user.password);
    if (!isValid) {
      await logAudit(user.id, 'PASSWORD_CHANGE_FAILED', { reason: 'invalid_current' }, req, 'FAILED');
      return res.status(400).json({ message: 'Current password is incorrect' });
    }

    const hashedPassword = await bcrypt.hash(newPassword, 12);
    await prisma.user.update({
      where: { id: user.id },
      data: { password: hashedPassword },
    });

    await logAudit(user.id, 'PASSWORD_CHANGED', { method: 'self_service' }, req, 'SUCCESS');

    res.json({ success: true, message: 'Password updated successfully' });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

export const updateProfile = async (req, res) => {
  try {
    const { name, linkedinUrl } = req.body;
    const data = {};
    if (name) data.name = name;
    if (linkedinUrl !== undefined) data.linkedinUrl = linkedinUrl;
    if (req.file) data.profilePhoto = req.file.path;
    const user = await prisma.user.update({ where: { id: req.user.id }, data });
    const { password: _, ...userData } = user;
    res.json(userData);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};
