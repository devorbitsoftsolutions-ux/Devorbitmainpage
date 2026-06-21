import express from 'express';
import cors from 'cors';
import jwt from 'jsonwebtoken';
import bcrypt from 'bcryptjs';
import { createServer } from 'http';
import { Server } from 'socket.io';
import { createAdapter } from '@socket.io/redis-adapter';
import Redis from 'ioredis';
import path from 'path';
import { fileURLToPath } from 'url';
import prisma from './config/db.js';
import config from './config/index.js';
import { sendEmail } from './services/notificationService.js';


// LMS route imports
import authRoutes from './routes/auth.js';
import courseRoutes from './routes/courses.js';
import courseWeekRoutes from './routes/courseWeeks.js';
import projectRoutes from './routes/projects.js';
import discussionRoutes from './routes/discussions.js';
import certificateRoutes from './routes/certificates.js';
import feedbackRoutes from './routes/feedback.js';
import notificationRoutes from './routes/notifications.js';
import notificationReadRoutes from './routes/notificationRead.js';
import mentorRoutes from './routes/mentor.js';
import internRoutes from './routes/intern.js';
import paymentRoutes from './routes/payments.js';
import messageRoutes from './routes/messages.js';
import curriculumRoutes from './routes/curriculum.js';
import internManagementRoutes from './routes/internManagement.js';
import certificateTemplateRoutes from './routes/certificateTemplates.js';
import enrollmentRoutes from './routes/enrollments.js';
import adminInternRoutes from './routes/adminInterns.js';
import deletionRequestRoutes from './routes/deletionRequests.js';
import adminDashboardRoutes from './routes/adminDashboard.js';
import adminManagementRoutes from './routes/admin.js';
import analyticsRoutes from './routes/analytics.js';
import announcementRoutes from './routes/announcements.js';
import batchDiscussionRoutes from './routes/batchDiscussions.js';
import roleRoutes from './routes/roles.js';
import formBuilderRoutes from './routes/formBuilder.js';
import { authenticate as lmsAuthenticate } from './middleware/auth.js';
import { chatWithAI } from './controllers/chatController.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const PORT = config.port || 4580;
const JWT_SECRET = 'devorbit-admin-secret-2026';

const app = express();
const httpServer = createServer(app);
const io = new Server(httpServer, {
  cors: {
    origin: [...config.clientUrls, 'http://localhost:4580'],
    credentials: true,
  },
});
app.locals.io = io;

// Redis adapter (optional)
try {
  const pubClient = new Redis(config.redisUrl, { connectTimeout: 3000, lazyConnect: true, retryStrategy: () => null });
  const subClient = new Redis(config.redisUrl, { connectTimeout: 3000, lazyConnect: true, retryStrategy: () => null });
  pubClient.on('error', () => {});
  subClient.on('error', () => {});
  await Promise.race([
    Promise.all([pubClient.connect(), subClient.connect()]),
    new Promise((_, reject) => setTimeout(() => reject(new Error('Redis timeout')), 3000)),
  ]);
  io.adapter(createAdapter(pubClient, subClient));
  console.log('Redis adapter attached to Socket.IO');
} catch (e) {
  console.warn('Redis not available, Socket.IO runs without adapter');
}

io.on('connection', (socket) => {
  socket.on('join-course', (courseId) => {
    socket.join(`course:${courseId}`);
  });
  socket.on('join-user', (userId) => {
    if (userId) socket.join(`user:${userId}`);
  });
  socket.on('new-post', (data) => {
    socket.to(`course:${data.courseId}`).emit('post-created', data);
  });
  socket.on('new-message', (data) => {
    socket.to(`user:${data.receiverId}`).emit('message-received', data);
  });
  socket.on('mark-read', (data) => {
    socket.to(`user:${data.senderId}`).emit('messages-read', { conversationWith: data.receiverId });
  });
});

// --- Stripe webhook raw body ---
app.use('/api/payments/webhook', express.raw({ type: 'application/json' }));

// --- Middleware ---
app.use(cors({
  origin: [...config.clientUrls, 'http://localhost:4580'],
  credentials: true,
}));
app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true }));
app.use('/uploads', express.static(path.join(__dirname, '..', 'uploads')));
app.use(express.static(path.join(__dirname, '..', 'public')));

// --- SSE clients ---
let sseClients = [];

function broadcast(event, data) {
  const msg = `event: ${event}\ndata: ${JSON.stringify(data)}\n\n`;
  sseClients = sseClients.filter(res => {
    try { res.write(msg); return true; }
    catch { return false; }
  });
}

// --- Helper functions (from applicant-portal) ---
function generateTempPassword() {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZabcdefghjkmnpqrstuvwxyz23456789';
  let pw = '';
  for (let i = 0; i < 8; i++) {
    pw += chars.charAt(Math.floor(Math.random() * chars.length));
  }
  return 'Mentor@' + pw;
}

async function nextApplicantId() {
  const last = await prisma.application.findFirst({
    orderBy: { applicantId: 'desc' },
    select: { applicantId: true },
  });
  if (!last?.applicantId) return 'INT-000001';
  const num = parseInt(last.applicantId.replace('INT-', ''), 10);
  return `INT-${String(num + 1).padStart(6, '0')}`;
}

async function nextBatchId() {
  const last = await prisma.batch.findFirst({
    orderBy: { batchId: 'desc' },
    select: { batchId: true },
  });
  if (!last?.batchId) return 'BATCH-1001';
  const num = parseInt(last.batchId.replace('BATCH-', ''), 10);
  return `BATCH-${num + 1}`;
}

const COURSE_MAP = {
  'Web Development': 'Full Stack Web Development Internship',
  'Mobile Development': 'Full Stack Web Development Internship',
  'UI/UX Design': 'Full Stack Web Development Internship',
  'QA Testing': 'Full Stack Web Development Internship',
  'Data Science': 'Python for Data Science Internship',
  'AI/ML': 'Python for Data Science Internship',
  'Digital Marketing': 'Full Stack Web Development Internship',
};

async function ensureCourse(program) {
  const courseTitle = COURSE_MAP[program] || 'Full Stack Web Development Internship';
  let course = await prisma.course.findFirst({ where: { title: courseTitle } });
  if (!course) {
    course = await prisma.course.create({
      data: { title: courseTitle, description: `${program || 'Internship'} Program` },
    });
  }
  return course;
}

async function nextMentorStaffId() {
  const all = await prisma.user.findMany({
    where: { role: 'mentor', staffId: { not: null } },
    select: { staffId: true },
  });
  let max = 0;
  for (const u of all) {
    const m = (u.staffId || '').match(/^MEN-(\d+)$/);
    if (m) {
      const n = parseInt(m[1], 10);
      if (n > max) max = n;
    }
  }
  return `MEN-${String(max + 1).padStart(6, '0')}`;
}

function autoAssignMentor(batch, mentors) {
  if (!batch?.mentors?.length) return null;
  const available = batch.mentors
    .filter(bm => {
      const mentor = mentors?.find(u => u.id === bm.mentorId);
      return mentor && (bm.assignedCount || 0) < bm.capacity;
    })
    .sort((a, b) => (a.assignedCount || 0) - (b.assignedCount || 0));
  return available[0] || null;
}

// --- Admin Auth (moved from /api/auth/login to avoid conflict with LMS auth) ---
const ADMIN_USER = { username: 'admin', password: bcrypt.hashSync('admin123', 10) };

function adminAuth(req, res, next) {
  const header = req.headers.authorization;
  if (!header || !header.startsWith('Bearer ')) {
    return res.status(401).json({ error: 'Unauthorized' });
  }
  try {
    const payload = jwt.verify(header.slice(7), JWT_SECRET);
    req.admin = payload;
    next();
  } catch {
    return res.status(401).json({ error: 'Invalid token' });
  }
}

app.post('/api/admin/login', async (req, res) => {
  const { username, password } = req.body;
  if (!username || !password) return res.status(400).json({ error: 'Missing credentials' });
  if (username !== ADMIN_USER.username || !bcrypt.compareSync(password, ADMIN_USER.password)) {
    return res.status(401).json({ error: 'Invalid credentials' });
  }
  const token = jwt.sign({ username }, JWT_SECRET, { expiresIn: '24h' });
  res.json({ token });
});

// --- Applicant login (keeps previous route) ---
app.post('/api/auth/login-applicant', async (req, res) => {
  const { applicantId, email, password } = req.body;
  if ((!applicantId && !email) || !password) {
    return res.status(400).json({ error: 'Credentials required' });
  }
  let user;
  if (email) {
    user = await prisma.user.findFirst({ where: { email } });
  }
  if (!user && applicantId) {
    const application = await prisma.application.findUnique({ where: { applicantId } });
    if (application?.userId) {
      user = await prisma.user.findUnique({ where: { id: application.userId } });
    }
  }
  if (!user) return res.status(401).json({ error: 'Invalid credentials' });
  if (!bcrypt.compareSync(password, user.password)) {
    return res.status(401).json({ error: 'Invalid credentials' });
  }
  const token = jwt.sign({ userId: user.id, role: user.role, name: user.name }, JWT_SECRET, { expiresIn: '24h' });
  const mentor = user.role === 'mentor' ? { id: user.id, name: user.name, email: user.email, staffId: user.staffId } : undefined;
  res.json({ token, user: { id: user.id, name: user.name, email: user.email, role: user.role }, mentor });
});

app.get('/api/auth/verify', adminAuth, (req, res) => res.json({ valid: true }));

// --- POST /api/apply (public) ---
app.post('/api/apply', async (req, res) => {
  const body = req.body;
  const required = ['fullName', 'fatherName', 'email', 'phone'];
  for (const f of required) {
    if (!body[f] || !body[f].trim()) return res.status(400).json({ error: `${f} is required` });
  }

  const applicantId = await nextApplicantId();

  // Collect known fields and extra fields dynamically
  const knownScalarFields = ['fullName', 'fatherName', 'email', 'phone', 'role', 'projects', 'portfolioLinks', 'problemSolving', 'motivation', 'workPreference', 'githubUrl', 'linkedinUrl', 'extraInfo', 'skills', 'technicalSkills'];
  const knownJsonFields = ['degree', 'institution', 'graduationDate', 'hasExperience', 'experienceDetail', 'availability', 'startDate', 'proficiency'];
  const extra = {};

  for (const key of Object.keys(body)) {
    if (!knownScalarFields.includes(key) && !knownJsonFields.includes(key) && key !== 'phoneCode') {
      extra[key] = body[key];
    }
  }

  const skills = body.skills || body.technicalSkills || '';

  const record = await prisma.application.create({
    data: {
      applicantId,
      fullName: body.fullName.trim(),
      fatherName: body.fatherName.trim(),
      email: body.email.trim(),
      phone: body.phone.trim(),
      education: {
        degree: body.degree || '',
        institution: body.institution || '',
        graduation: body.graduationDate || '',
      },
      role: body.role || '',
      technicalSkills: skills,
      projects: body.projects || '',
      portfolioLinks: body.portfolioLinks || '',
      previousExperience: {
        hasExperience: body.hasExperience === 'yes',
        description: body.experienceDetail || '',
      },
      problemSolving: body.problemSolving || '',
      motivation: body.motivation || '',
      availability: {
        hoursPerWeek: body.availability || '',
        startDate: body.startDate || '',
      },
      github: body.githubUrl || '',
      linkedin: body.linkedinUrl || '',
      workPreference: body.workPreference || '',
      proficiency: body.proficiency ? parseInt(body.proficiency, 10) : null,
      extraInfo: Object.keys(extra).length ? JSON.stringify(extra) : (body.extraInfo || ''),
      status: 'new',
      adminNotes: '',
      statusHistory: [{
        status: 'new',
        note: 'Application received',
        timestamp: new Date().toISOString(),
        admin: 'system',
      }],
      submittedAt: new Date(),
    },
  });

  broadcast('new-applicant', record);
  io.emit('enrollment-sync', { type: 'new-applicant' });

  // Send thank-you email (fire-and-forget, don't block response)
  sendThankYouEmail(body.email, body.fullName).catch(err =>
    console.error('[Apply] Thank-you email failed:', err.message)
  );

  res.status(201).json({ success: true, applicantId });
});

function sendThankYouEmail(email, name) {
  const html = `<!DOCTYPE html>
<html lang="en"><head><meta charset="utf-8"><style>body{margin:0;padding:0;background:#f1f5f9;font-family:'Segoe UI',Arial,sans-serif}</style></head><body>
<div style="max-width:520px;margin:30px auto;background:#ffffff;border-radius:12px;overflow:hidden;box-shadow:0 2px 8px rgba(0,0,0,0.08)">
  <div style="background:linear-gradient(135deg,#1e40af,#3b82f6);padding:32px 36px;text-align:center">
    <h1 style="color:#ffffff;margin:0;font-size:22px;font-weight:700">DevOrbit</h1>
    <p style="color:#bfdbfe;margin:4px 0 0;font-size:13px">Innovation &amp; Excellence</p>
  </div>
  <div style="padding:32px 36px">
    <p style="color:#334155;font-size:15px;line-height:1.7">Dear <strong>${name.replace(/</g,'&lt;')}</strong>,</p>
    <p style="color:#475569;font-size:14px;line-height:1.7">Thank you for submitting your application to DevOrbit. We have received your application and our team will review it shortly.</p>
    <p style="color:#475569;font-size:14px;line-height:1.7">If your application is shortlisted, we will reach out to you with further details. You can expect to hear back from us within 24 hours.</p>
    <p style="color:#475569;font-size:14px;line-height:1.7">We appreciate your interest in joining our team and wish you the best of luck!</p>
    <hr style="border:none;border-top:1px solid #e2e8f0;margin:24px 0">
    <p style="color:#64748b;font-size:13px;line-height:1.6">Best regards,<br><strong style="color:#0f172a">HR Department</strong><br>DevOrbit</p>
  </div>
</div></body></html>`;

  return sendEmail(email, 'Application Received – DevOrbit', html);
}

// --- GET /api/applicants (admin) ---
app.get('/api/applicants', adminAuth, async (req, res) => {
  const applicants = await prisma.application.findMany({
    orderBy: { submittedAt: 'desc' },
  });
  res.json(applicants);
});

// --- POST /api/applicants/send-message ---
app.post('/api/applicants/send-message', adminAuth, async (req, res) => {
  const { applicantIds, messageType, customText, customSubject, reason, recipientType } = req.body;

  if (!Array.isArray(applicantIds) || !applicantIds.length) {
    return res.status(400).json({ error: 'applicantIds must be a non-empty array' });
  }
  if (!['selection', 'approved', 'rejection', 'custom'].includes(messageType)) {
    return res.status(400).json({ error: 'Invalid messageType' });
  }
  if (messageType === 'custom' && (!customText || !customText.trim())) {
    return res.status(400).json({ error: 'customText is required for custom message type' });
  }
  if (!reason || !reason.trim()) {
    return res.status(400).json({ error: 'reason is required' });
  }

  let label;
  let people;

  if (recipientType === 'employee') {
    label = 'Employee';
    people = await prisma.user.findMany({
      where: { id: { in: applicantIds }, role: 'mentor' },
    });
    if (!people.length) {
      return res.status(404).json({ error: 'No employees found with the given IDs' });
    }
  } else if (recipientType === 'intern') {
    label = 'Intern';
    people = await prisma.application.findMany({
      where: { applicantId: { in: applicantIds }, status: { in: ['selected', 'enrolled', 'hired'] } },
    });
    if (!people.length) {
      return res.status(404).json({ error: 'No interns found with the given IDs' });
    }
  } else {
    label = 'Applicant';
    people = await prisma.application.findMany({
      where: { applicantId: { in: applicantIds } },
    });
    if (!people.length) {
      return res.status(404).json({ error: 'No applicants found' });
    }
  }

  const msgTemplates = {
    selection: {
      subject: 'Selection Update – Shortlisted',
      body: 'Congratulations. We are pleased to inform you that you have been shortlisted for the next stage of our evaluation process. Further instructions will be communicated shortly.',
    },
    approved: {
      subject: 'Congratulations – Application Approved',
      body: 'Congratulations. Your application/process has been successfully approved. We appreciate your efforts and look forward to your continued association with the organization.',
    },
    rejection: {
      subject: 'Application Update – Status',
      body: 'Thank you for your interest and participation. After careful review, we regret to inform you that your application was not selected at this time. We encourage you to apply again in the future.',
    },
  };

  function buildProfessionalEmailHtml({ name, id, messageType: msgType, reason: msgReason, customText: msgCustomText, customSubject: msgCustomSubject }) {
    const now = new Date();
    const dateStr = now.toLocaleDateString('en-US', { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' });
    const timeStr = now.toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit' });

    const tpl = msgTemplates[msgType] || { subject: msgCustomSubject || 'Message from DevOrbit', body: msgCustomText || '' };
    const subject = msgType === 'custom' && msgCustomSubject ? msgCustomSubject : tpl.subject;
    const mainContent = msgType === 'custom' ? (msgCustomText || '') : tpl.body;
    const msgTypeLabel = { selection: 'Selection Update', approved: 'Approved', rejection: 'Rejection', custom: 'Custom Message' }[msgType] || msgType;

    const html = `<!DOCTYPE html>
<html lang="en">
<head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1.0">
<style>body{margin:0;padding:0;background-color:#f1f5f9;font-family:'Segoe UI',Arial,sans-serif}table{border-collapse:collapse}</style></head>
<body>
<div style="max-width:600px;margin:40px auto;background:#ffffff;border-radius:12px;overflow:hidden;box-shadow:0 4px 6px -1px rgba(0,0,0,0.1)">
  <div style="background:linear-gradient(135deg,#1e40af,#3b82f6);padding:35px 40px;text-align:center">
    <h1 style="color:#ffffff;margin:0;font-size:24px;font-weight:700">DevOrbit</h1>
    <p style="color:#bfdbfe;margin:4px 0 0;font-size:14px">Innovation &amp; Excellence</p>
  </div>
  <div style="padding:40px">
    <p style="color:#94a3b8;font-size:13px;margin:0 0 20px">${dateStr} at ${timeStr}</p>
    <h2 style="color:#0f172a;font-size:20px;margin:0 0 20px;padding-bottom:12px;border-bottom:2px solid #e2e8f0">${subject}</h2>
    <p style="color:#334155;font-size:15px;line-height:1.6">Dear <strong>${name}</strong>,</p>
    <p style="color:#475569;font-size:14px;line-height:1.6">This message is regarding your application/employment record.</p>
    <table style="width:100%;border-collapse:collapse;margin:20px 0;background:#f8fafc;border-radius:8px;overflow:hidden">
      <tr><td style="padding:12px 16px;border-bottom:1px solid #e2e8f0;color:#64748b;font-size:13px;font-weight:600;width:120px">Name</td>
          <td style="padding:12px 16px;border-bottom:1px solid #e2e8f0;color:#0f172a;font-size:14px">${name}</td></tr>
      <tr><td style="padding:12px 16px;border-bottom:1px solid #e2e8f0;color:#64748b;font-size:13px;font-weight:600">${label} ID</td>
          <td style="padding:12px 16px;border-bottom:1px solid #e2e8f0;color:#0f172a;font-size:14px">${id}</td></tr>
      <tr><td style="padding:12px 16px;border-bottom:1px solid #e2e8f0;color:#64748b;font-size:13px;font-weight:600">Message Type</td>
          <td style="padding:12px 16px;border-bottom:1px solid #e2e8f0;color:#0f172a;font-size:14px">${msgTypeLabel}</td></tr>
      <tr><td style="padding:12px 16px;border-bottom:1px solid #e2e8f0;color:#64748b;font-size:13px;font-weight:600">Reason</td>
          <td style="padding:12px 16px;border-bottom:1px solid #e2e8f0;color:#0f172a;font-size:14px">${msgReason ? msgReason.replace(/</g,'&lt;').replace(/>/g,'&gt;') : 'N/A'}</td></tr>
      <tr><td style="padding:12px 16px;color:#64748b;font-size:13px;font-weight:600">Date</td>
          <td style="padding:12px 16px;color:#0f172a;font-size:14px">${dateStr}</td></tr>
    </table>
    <hr style="border:none;border-top:1px solid #e2e8f0;margin:24px 0">
    <p style="color:#334155;font-size:15px;line-height:1.7">${mainContent.replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/\n/g, '<br>')}</p>
  </div>
  <div style="background:#f8fafc;padding:30px 40px;text-align:center;border-top:1px solid #e2e8f0">
    <p style="color:#0f172a;font-weight:600;margin:0 0 4px;font-size:15px">HR Department</p>
    <p style="color:#64748b;font-size:13px;margin:2px 0">DevOrbit</p>
    <p style="color:#3b82f6;font-size:13px;margin:2px 0">contact@devorbit.com</p>
    <p style="color:#94a3b8;font-size:11px;margin:12px 0 0">This is an automated message from the DevOrbit administration system.</p>
  </div>
</div>
</body>
</html>`;

    return { subject, html };
  }

  const recipients = people.map(p => {
    let personName, personId, personEmail;
    if (recipientType === 'employee') {
      personName = p.name;
      personId = p.staffId || p.id;
      personEmail = p.email;
    } else {
      personName = p.fullName;
      personId = p.applicantId;
      personEmail = p.email;
    }

    const { subject, html } = buildProfessionalEmailHtml({
      name: personName,
      id: personId,
      messageType,
      reason,
      customText,
      customSubject,
    });
    return {
      email: personEmail,
      name: personName,
      applicantId: personId,
      subject,
      html,
      data: {
        personId,
        name: personName,
        messageType,
        reason,
        recipientType: recipientType || 'applicant',
      },
    };
  });

  const apiKey = process.env.EMAIL_API_KEY;
  const emailApiUrl = process.env.EMAIL_API_URL || 'http://localhost:3000/api/email';

  try {
    const results = await Promise.allSettled(recipients.map(r =>
      fetch(`${emailApiUrl}/send-direct`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'X-API-Key': apiKey },
        body: JSON.stringify({
          recipients: [{
            email: r.email,
            name: r.name,
            applicantId: r.applicantId,
            data: r.data,
          }],
          subject: r.subject,
          bodyHtml: r.html,
        }),
      })
    ));

    let sent = 0, failed = 0;
    results.forEach(r => {
      if (r.status === 'fulfilled' && r.value.ok) sent++;
      else failed++;
    });

    res.json({ sent, failed, total: recipients.length });
  } catch (e) {
    console.error('[Send Message Proxy] Error:', e.message);
    res.status(502).json({ sent: 0, failed: recipients.length, errors: [`Email API error: ${e.message}`] });
  }
});

// --- PATCH /api/applicants/:id (admin) ---
app.patch('/api/applicants/:id', adminAuth, async (req, res) => {
  const { id } = req.params;
  const { status, newNote, university, fullName, email } = req.body;

  const applicant = await prisma.application.findUnique({ where: { applicantId: id } });
  if (!applicant) return res.status(404).json({ error: 'Applicant not found' });

  const oldStatus = applicant.status;
  const entry = { timestamp: new Date().toISOString(), admin: req.admin?.username || 'admin' };

  const updateData = {};
  if (fullName) updateData.fullName = fullName;
  if (email) updateData.email = email;
  if (status && status !== oldStatus) {
    updateData.status = status;
    entry.status = status;
  }
  if (university !== undefined) {
    updateData.education = { ...(applicant.education || {}), institution: university };
  }

  let updatedNotes = applicant.adminNotes || '';
  if (newNote) {
    updatedNotes = updatedNotes +
      (updatedNotes ? '\n---\n' : '') +
      `[${entry.timestamp}] ${req.admin?.username || 'admin'}: ${newNote}`;
    updateData.adminNotes = updatedNotes;
    entry.note = newNote;
  }

  const currentHistory = Array.isArray(applicant.statusHistory) ? applicant.statusHistory : [];
  if (entry.status || entry.note) {
    updateData.statusHistory = [...currentHistory, entry];
  }

  const updated = await prisma.application.update({
    where: { applicantId: id },
    data: updateData,
  });

  broadcast('update-applicant', updated);
  io.emit('enrollment-sync', { type: 'status-changed' });
  res.json(updated);
});

// --- DELETE /api/applicants/:id (admin) ---
app.delete('/api/applicants/:id', adminAuth, async (req, res) => {
  try {
    const { id } = req.params;
    const applicant = await prisma.application.findUnique({ where: { applicantId: id } });
    if (!applicant) return res.status(404).json({ error: 'Applicant not found' });

    await prisma.application.delete({ where: { applicantId: id } });

    if (applicant.userId) {
      await prisma.user.delete({ where: { id: applicant.userId } }).catch(() => {});
    }

    broadcast('delete-applicant', { applicantId: id });
    io.emit('enrollment-sync', { type: 'status-changed' });
    res.json({ success: true, applicantId: id });
  } catch (error) {
    console.error('Delete applicant error:', error);
    res.status(500).json({ error: error.message });
  }
});

// --- POST /api/applicants/:id/enroll ---
app.post('/api/applicants/:id/enroll', adminAuth, async (req, res) => {
  const { id } = req.params;
  const { batchId, mentorId, password } = req.body;

  const applicant = await prisma.application.findUnique({ where: { applicantId: id } });
  if (!applicant) return res.status(404).json({ error: 'Applicant not found' });
  if (applicant.batchId) return res.status(400).json({ error: 'Already enrolled in a batch' });

  const batch = await prisma.batch.findUnique({
    where: { batchId },
    include: { mentors: true },
  });
  if (!batch) return res.status(404).json({ error: 'Batch not found' });

  let mentorUser = null;
  if (mentorId) {
    const bm = batch.mentors.find(bm => bm.mentorId === mentorId);
    if (!bm) return res.status(404).json({ error: 'Mentor not found in batch' });
    if ((bm.assignedCount || 0) >= bm.capacity) {
      return res.status(400).json({ error: 'Mentor at full capacity' });
    }
    mentorUser = await prisma.user.findUnique({ where: { id: mentorId } });
  }
  if (!mentorUser && batch.mentors?.length > 0) {
    const available = batch.mentors
      .filter(bm => (bm.assignedCount || 0) < bm.capacity)
      .sort((a, b) => (a.assignedCount || 0) - (b.assignedCount || 0));
    if (available.length > 0) {
      mentorUser = await prisma.user.findUnique({ where: { id: available[0].mentorId } });
    }
  }

  const internPassword = password || generateTempPassword();
  const hashedPassword = bcrypt.hashSync(internPassword, 10);

  let user = await prisma.user.findUnique({ where: { applicantId: applicant.applicantId } });
  if (!user) {
    user = await prisma.user.create({
      data: {
        name: applicant.fullName,
        email: applicant.email,
        password: hashedPassword,
        role: 'intern',
        phone: applicant.phone || '',
        applicantId: applicant.applicantId,
      },
    });
  }

  let courseId = batch.courseId;
  if (!courseId) {
    const title = batch.program ? `${batch.program} Internship` : 'Full Stack Web Development Internship';
    let course = await prisma.course.findFirst({ where: { title } });
    if (!course) {
      course = await prisma.course.findFirst({ orderBy: { createdAt: 'asc' } });
    }
    if (!course) {
      course = await prisma.course.create({
        data: { title, description: `Auto-created for batch ${batch.name}` },
      });
    }
    courseId = course.id;
  }
  if (!batch.courseId && courseId) {
    await prisma.batch.update({
      where: { id: batch.id },
      data: { courseId },
    });
  }

  await prisma.enrollment.upsert({
    where: { userId_courseId: { userId: user.id, courseId } },
    create: {
      userId: user.id,
      courseId,
      mentorId: mentorUser?.id || null,
      batchId: batch.batchId,
      status: 'approved',
      internId: applicant.applicantId,
      approvedAt: new Date(),
    },
    update: {
      mentorId: mentorUser?.id || null,
      batchId: batch.batchId,
      status: 'approved',
      internId: applicant.applicantId,
    },
  }).catch(() => {});

  if (mentorUser) {
    await prisma.batchMentor.updateMany({
      where: { batchId: batch.id, mentorId: mentorUser.id },
      data: { assignedCount: { increment: 1 } },
    });
  }

  const currentHistory = Array.isArray(applicant.statusHistory) ? applicant.statusHistory : [];
  const updated = await prisma.application.update({
    where: { applicantId: id },
    data: {
      batchId,
      mentorId: mentorUser?.id || null,
      userId: user.id,
      status: 'enrolled',
      passwordSet: true,
      statusHistory: [...currentHistory, {
        status: 'enrolled',
        note: `Enrolled in batch ${batch.name}${mentorUser ? ' with mentor ' + mentorUser.name : ''}`,
        timestamp: new Date().toISOString(),
        admin: req.admin?.username || 'admin',
      }],
    },
  });

  broadcast('update-applicant', updated);
  io.emit('enrollment-sync', { type: 'enrolled' });
  res.status(201).json({ applicant: updated, user: { id: user.id, name: user.name, email: user.email }, password: internPassword });
});

// --- BATCH CRUD ---

app.get('/api/batches', adminAuth, async (req, res) => {
  const batches = await prisma.batch.findMany({
    include: { mentors: {
        include: {
          mentor: {
            select: { id: true, name: true, email: true, phone: true, staffId: true },
          },
        },
      },
    },
    orderBy: { createdAt: 'desc' },
  });

  const transformed = await Promise.all(batches.map(async b => {
    const enrolledCount = await prisma.application.count({
      where: { batchId: b.batchId, status: 'enrolled' },
    });
    return {
      id: b.id,
      batchId: b.batchId,
      name: b.name,
      description: b.description || '',
      program: b.program || '',
      maxCapacity: b.maxCapacity,
      enrolledCount,
      startDate: b.startDate ? b.startDate.toISOString().split('T')[0] : '',
      endDate: b.endDate ? b.endDate.toISOString().split('T')[0] : '',
      schedule: b.schedule || '',
      status: b.status,
      mentors: b.mentors.map(bm => ({
        mentorId: bm.mentor.id,
        staffId: bm.mentor.staffId,
        poolMentorId: bm.mentor.id,
        name: bm.mentor.name,
        email: bm.mentor.email,
        phone: bm.mentor.phone || '',
        capacity: bm.capacity,
        assignedCount: bm.assignedCount,
      })),
      createdAt: b.createdAt.toISOString(),
      createdBy: 'admin',
    };
  }));

  res.json(transformed);
});

app.get('/api/batches/:id', adminAuth, async (req, res) => {
  const batch = await prisma.batch.findUnique({
    where: { batchId: req.params.id },
    include: { mentors: {
        include: {
          mentor: {
            select: { id: true, name: true, email: true, phone: true, staffId: true },
          },
        },
      },
    },
  });
  if (!batch) return res.status(404).json({ error: 'Batch not found' });

  const applicants = await prisma.application.findMany({
    where: { batchId: req.params.id },
    orderBy: { submittedAt: 'desc' },
  });

  const enrolledCount = applicants.filter(a => a.status === 'enrolled').length;

  res.json({
    id: batch.id,
    batchId: batch.batchId,
    name: batch.name,
    description: batch.description || '',
    program: batch.program || '',
    maxCapacity: batch.maxCapacity,
    enrolledCount,
    startDate: batch.startDate ? batch.startDate.toISOString().split('T')[0] : '',
    endDate: batch.endDate ? batch.endDate.toISOString().split('T')[0] : '',
    schedule: '',
    status: batch.status,
    mentors: batch.mentors.map(bm => ({
      mentorId: bm.mentor.id,
      staffId: bm.mentor.staffId,
      poolMentorId: bm.mentor.id,
      name: bm.mentor.name,
      email: bm.mentor.email,
      phone: bm.mentor.phone || '',
      capacity: bm.capacity,
      assignedCount: bm.assignedCount,
    })),
    createdAt: batch.createdAt.toISOString(),
    createdBy: 'admin',
    applicants,
  });
});

app.post('/api/batches', adminAuth, async (req, res) => {
  const { name, description, program, mentors: mentorInput, maxCapacity, startDate, endDate, schedule } = req.body;
  if (!name || !name.trim()) return res.status(400).json({ error: 'Batch name is required' });

  const newBatchId = await nextBatchId();
  const course = program ? await ensureCourse(program) : null;

  let selectedMentors = [];
  if (mentorInput?.length) {
    const mentorIds = mentorInput.map(m => m.mentorId);
    selectedMentors = await prisma.user.findMany({
      where: { id: { in: mentorIds }, role: 'mentor' },
    });
  }

  const mentorCapMap = {};
  if (mentorInput) {
    mentorInput.forEach(m => { mentorCapMap[m.mentorId] = parseInt(m.capacity, 10) || 10; });
  }

  const batch = await prisma.batch.create({
    data: {
      batchId: newBatchId,
      name: name.trim(),
      description: description || '',
      program: program || '',
      courseId: course?.id || null,
      maxCapacity: parseInt(maxCapacity, 10) || 20,
      startDate: startDate ? new Date(startDate) : null,
      endDate: endDate ? new Date(endDate) : null,
      schedule: schedule || null,
      status: 'upcoming',
      mentors: {
        create: selectedMentors.map(m => ({
          mentorId: m.id,
          capacity: mentorCapMap[m.id] || 10,
          assignedCount: 0,
        })),
      },
    },
    include: { mentors: {
        include: {
          mentor: {
            select: { id: true, name: true, email: true, phone: true, staffId: true },
          },
        },
      },
    },
  });

  broadcast('data-changed', { file: 'batches' });
  io.emit('enrollment-sync', { type: 'intern-assigned' });
  res.status(201).json({
    id: batch.id,
    batchId: batch.batchId,
    name: batch.name,
    description: batch.description || '',
    program: batch.program || '',
    maxCapacity: batch.maxCapacity,
    enrolledCount: 0,
    startDate: batch.startDate ? batch.startDate.toISOString().split('T')[0] : '',
    endDate: batch.endDate ? batch.endDate.toISOString().split('T')[0] : '',
    schedule: schedule || '',
    status: batch.status,
    mentors: batch.mentors.map(bm => ({
      mentorId: bm.mentor.id,
      staffId: bm.mentor.staffId,
      poolMentorId: bm.mentor.id,
      name: bm.mentor.name,
      email: bm.mentor.email,
      phone: bm.mentor.phone || '',
      capacity: bm.capacity,
      assignedCount: bm.assignedCount,
    })),
    createdAt: batch.createdAt.toISOString(),
    createdBy: req.admin?.username || 'admin',
    autoPasswords: {},
  });
});

app.patch('/api/batches/:id', adminAuth, async (req, res) => {
  const batch = await prisma.batch.findUnique({ where: { batchId: req.params.id } });
  if (!batch) return res.status(404).json({ error: 'Batch not found' });

  const allowed = ['name', 'description', 'program', 'maxCapacity', 'startDate', 'endDate', 'schedule', 'status'];
  const updateData = {};
  for (const key of allowed) {
    if (req.body[key] !== undefined) {
      if (key === 'maxCapacity') updateData[key] = parseInt(req.body[key], 10);
      else if (key === 'startDate' || key === 'endDate') updateData[key] = req.body[key] ? new Date(req.body[key]) : null;
      else updateData[key] = req.body[key];
    }
  }

  const updated = await prisma.batch.update({
    where: { batchId: req.params.id },
    data: updateData,
  });

  broadcast('update-batch', updated);
  res.json(updated);
});

app.delete('/api/batches/:id', adminAuth, async (req, res) => {
  const batch = await prisma.batch.findUnique({ where: { batchId: req.params.id } });
  if (!batch) return res.status(404).json({ error: 'Batch not found' });

  await prisma.application.updateMany({
    where: { batchId: req.params.id },
    data: { batchId: null, mentorId: null, status: 'new' },
  });

  await prisma.enrollment.updateMany({
    where: { batchId: req.params.id },
    data: { status: 'removed', batchId: null },
  });

  const batchMentors = await prisma.batchMentor.findMany({
    where: { batchId: batch.id },
    select: { mentorId: true },
  });
  const mentorIds = [...new Set(batchMentors.map(bm => bm.mentorId))];

  await prisma.batch.delete({ where: { batchId: req.params.id } });

  let deletedCount = 0;
  for (const mentorId of mentorIds) {
    const remaining = await prisma.batchMentor.count({ where: { mentorId } });
    if (remaining === 0) {
      await prisma.user.delete({ where: { id: mentorId } }).catch(() => {});
      deletedCount++;
    }
  }

  io.emit('enrollment-sync', { type: 'status-changed' });
  broadcast('delete-batch', { batchId: req.params.id });
  res.json({ success: true, deletedMentors: deletedCount });
});

app.post('/api/batches/:id/resync', adminAuth, async (req, res) => {
  res.json({ success: true, result: { message: 'No sync needed - shared database' } });
});

// --- BATCH ENROLLMENT ---

app.post('/api/batches/:batchId/enroll', adminAuth, async (req, res) => {
  const { applicantId, mentorId } = req.body;
  if (!applicantId) return res.status(400).json({ error: 'applicantId is required' });

  const batch = await prisma.batch.findUnique({
    where: { batchId: req.params.batchId },
    include: { mentors: {
        include: {
          mentor: {
            select: { id: true, name: true, email: true, phone: true, staffId: true },
          },
        },
      },
    },
  });
  if (!batch) return res.status(404).json({ error: 'Batch not found' });

  const enrolledCount = await prisma.application.count({
    where: { batchId: req.params.batchId, status: 'enrolled' },
  });
  if (enrolledCount >= batch.maxCapacity) {
    return res.status(400).json({ error: 'Batch is at full capacity' });
  }

  let batchMentor = null;
  if (mentorId) {
    batchMentor = batch.mentors.find(bm => bm.mentor.id === mentorId);
    if (!batchMentor) return res.status(404).json({ error: 'Mentor not found in batch' });
    if ((batchMentor.assignedCount || 0) >= batchMentor.capacity) {
      return res.status(400).json({ error: `Mentor ${batchMentor.mentor.name} is at full capacity` });
    }
  } else {
    const mentors = await prisma.user.findMany({
      where: { id: { in: batch.mentors.map(bm => bm.mentorId) } },
    });
    batchMentor = autoAssignMentor(batch, mentors);
  }

  const applicant = await prisma.application.findUnique({ where: { applicantId } });
  if (!applicant) return res.status(404).json({ error: 'Applicant not found' });
  if (applicant.batchId) return res.status(400).json({ error: 'Applicant is already enrolled in a batch' });

  let user;
  if (applicant.userId) {
    user = await prisma.user.findUnique({ where: { id: applicant.userId } });
  }
  if (!user) {
    user = await prisma.user.findUnique({ where: { applicantId: applicant.applicantId } });
  }
  if (!user) {
    const tempPassword = generateTempPassword();
    user = await prisma.user.create({
      data: {
        name: applicant.fullName,
        email: applicant.email,
        password: bcrypt.hashSync(tempPassword, 10),
        role: 'intern',
        phone: applicant.phone || '',
        applicantId: applicant.applicantId,
      },
    });
  }

  const currentHistory = Array.isArray(applicant.statusHistory) ? applicant.statusHistory : [];
  const updatedApplicant = await prisma.application.update({
    where: { applicantId },
    data: {
      batchId: req.params.batchId,
      mentorId: batchMentor?.mentor.id || null,
      userId: user.id,
      status: 'enrolled',
      passwordSet: true,
      statusHistory: [...currentHistory, {
        status: 'enrolled',
        note: `Enrolled in batch ${batch.name}${batchMentor ? ' with mentor ' + batchMentor.mentor.name : ''}`,
        timestamp: new Date().toISOString(),
        admin: req.admin?.username || 'admin',
      }],
    },
  });

  let courseId = batch.courseId;
  if (!courseId) {
    const title = batch.program ? `${batch.program} Internship` : 'Full Stack Web Development Internship';
    let course = await prisma.course.findFirst({ where: { title } });
    if (!course) course = await prisma.course.findFirst({ orderBy: { createdAt: 'asc' } });
    if (!course) {
      course = await prisma.course.create({
        data: { title, description: `Auto-created for batch ${batch.name}` },
      });
    }
    courseId = course.id;
  }
  if (!batch.courseId && courseId) {
    await prisma.batch.update({
      where: { id: batch.id },
      data: { courseId },
    });
  }
  await prisma.enrollment.upsert({
    where: { userId_courseId: { userId: user.id, courseId } },
    create: {
      userId: user.id,
      courseId,
      mentorId: batchMentor?.mentor.id || null,
      batchId: batch.batchId,
      status: 'approved',
      internId: applicant.applicantId,
      approvedAt: new Date(),
    },
    update: {
      mentorId: batchMentor?.mentor.id || null,
      batchId: batch.batchId,
      status: 'approved',
      internId: applicant.applicantId,
    },
  }).catch(err => console.error('Enrollment sync failed:', err?.message || err));

  if (batchMentor) {
    await prisma.batchMentor.update({
      where: { id: batchMentor.id },
      data: { assignedCount: { increment: 1 } },
    });
  }

  broadcast('update-applicant', updatedApplicant);
  broadcast('update-batch', { batchId: batch.batchId });
  io.emit('enrollment-sync', { type: 'enrolled' });

  res.json({ applicant: updatedApplicant, batch: { batchId: batch.batchId, name: batch.name } });
});

app.post('/api/batches/:batchId/remove', adminAuth, async (req, res) => {
  const { applicantId } = req.body;
  if (!applicantId) return res.status(400).json({ error: 'applicantId is required' });

  const batch = await prisma.batch.findUnique({
    where: { batchId: req.params.batchId },
    include: { mentors: true },
  });
  if (!batch) return res.status(404).json({ error: 'Batch not found' });

  const applicant = await prisma.application.findUnique({ where: { applicantId } });
  if (!applicant) return res.status(404).json({ error: 'Applicant not found' });
  if (applicant.batchId !== req.params.batchId) {
    return res.status(400).json({ error: 'Applicant is not in this batch' });
  }

  if (applicant.mentorId) {
    await prisma.batchMentor.updateMany({
      where: { batchId: batch.id, mentorId: applicant.mentorId, assignedCount: { gt: 0 } },
      data: { assignedCount: { decrement: 1 } },
    });
  }

  const currentHistory = Array.isArray(applicant.statusHistory) ? applicant.statusHistory : [];
  const updatedApplicant = await prisma.application.update({
    where: { applicantId },
    data: {
      batchId: null,
      mentorId: null,
      status: 'new',
      statusHistory: [...currentHistory, {
        status: 'removed',
        note: `Removed from batch ${batch.name}`,
        timestamp: new Date().toISOString(),
        admin: req.admin?.username || 'admin',
      }],
    },
  });

  if (applicant.userId) {
    await prisma.enrollment.updateMany({
      where: { userId: applicant.userId },
      data: { status: 'removed' },
    });
  }

  broadcast('update-applicant', updatedApplicant);
  broadcast('update-batch', { batchId: batch.batchId });
  io.emit('enrollment-sync', { type: 'status-changed' });
  res.json({ applicant: updatedApplicant, batch: { batchId: batch.batchId, name: batch.name } });
});

// --- ENROLLED INTERNS MANAGEMENT ---

app.get('/api/enrolled', adminAuth, async (req, res) => {
  const applicants = await prisma.application.findMany({
    where: { status: 'enrolled' },
    orderBy: { submittedAt: 'desc' },
  });

  const batchIds = [...new Set(applicants.map(a => a.batchId).filter(Boolean))];
  const batches = await prisma.batch.findMany({
    where: { batchId: { in: batchIds } },
    include: { mentors: {
        include: {
          mentor: {
            select: { id: true, name: true, email: true, staffId: true },
          },
        },
      },
    },
  });

  const enrolled = applicants.map(a => {
    const batch = batches.find(b => b.batchId === a.batchId);
    const bm = batch?.mentors?.find(bm => bm.mentorId === a.mentorId);
    const mentor = bm?.mentor;
    const enrollmentHist = (Array.isArray(a.statusHistory) ? a.statusHistory : []).find(h => h.status === 'enrolled');
    return {
      applicantId: a.applicantId,
      fullName: a.fullName,
      email: a.email,
      phone: a.phone || '',
      university: a.education?.institution || '',
      role: a.role || '',
      batchId: a.batchId,
      batchName: batch?.name || '',
      batchStatus: batch?.status || '',
      program: batch?.program || '',
      course: batch?.program || '',
      mentorId: a.mentorId,
      mentorName: mentor?.name || '',
      mentorEmail: mentor?.email || '',
      enrollmentDate: enrollmentHist?.timestamp || a.submittedAt?.toISOString?.() || a.submittedAt,
      status: a.status,
      adminNotes: a.adminNotes || '',
      enrolledBatchId: a.batchId,
      enrolledCourseId: batch?.program || '',
      progress: 0,
    };
  });

  enrolled.sort((a, b) => new Date(b.enrollmentDate) - new Date(a.enrollmentDate));
  res.json(enrolled);
});

app.post('/api/enrolled/:id/change-batch', adminAuth, async (req, res) => {
  const { newBatchId, newMentorId } = req.body;
  if (!newBatchId) return res.status(400).json({ error: 'newBatchId is required' });

  const applicant = await prisma.application.findUnique({ where: { applicantId: req.params.id } });
  if (!applicant) return res.status(404).json({ error: 'Applicant not found' });
  if (applicant.status !== 'enrolled') return res.status(400).json({ error: 'Applicant is not enrolled' });

  const [oldBatchRecord, newBatch] = await Promise.all([
    applicant.batchId ? prisma.batch.findUnique({
      where: { batchId: applicant.batchId },
      include: { mentors: true },
    }) : null,
    prisma.batch.findUnique({
      where: { batchId: newBatchId },
      include: { mentors: true },
    }),
  ]);

  if (!newBatch) return res.status(404).json({ error: 'New batch not found' });
  const newEnrolledCount = await prisma.application.count({
    where: { batchId: newBatchId, status: 'enrolled' },
  });
  if (newEnrolledCount >= newBatch.maxCapacity) {
    return res.status(400).json({ error: 'New batch is at full capacity' });
  }

  if (applicant.mentorId && oldBatchRecord) {
    await prisma.batchMentor.updateMany({
      where: { batchId: oldBatchRecord.id, mentorId: applicant.mentorId, assignedCount: { gt: 0 } },
      data: { assignedCount: { decrement: 1 } },
    });
  }

  let newBatchMentor = null;
  if (newMentorId) {
    newBatchMentor = newBatch.mentors.find(bm => bm.mentorId === newMentorId);
    if (!newBatchMentor) return res.status(404).json({ error: 'Mentor not found in new batch' });
    if ((newBatchMentor.assignedCount || 0) >= newBatchMentor.capacity) {
      return res.status(400).json({ error: 'New mentor is at full capacity' });
    }
  } else {
    const mentors = await prisma.user.findMany({
      where: { id: { in: newBatch.mentors.map(bm => bm.mentorId) } },
    });
    newBatchMentor = autoAssignMentor(newBatch, mentors);
  }

  if (newBatchMentor) {
    await prisma.batchMentor.update({
      where: { id: newBatchMentor.id },
      data: { assignedCount: { increment: 1 } },
    });
  }

  const currentHistory = Array.isArray(applicant.statusHistory) ? applicant.statusHistory : [];
  const updated = await prisma.application.update({
    where: { applicantId: req.params.id },
    data: {
      batchId: newBatchId,
      mentorId: newBatchMentor?.mentorId || null,
      statusHistory: [...currentHistory, {
        status: 'batch-changed',
        note: `Moved from batch ${oldBatchRecord?.name || 'unknown'} to ${newBatch.name}${newBatchMentor ? ', mentor: ' + (await prisma.user.findUnique({ where: { id: newBatchMentor.mentorId } }))?.name : ''}`,
        timestamp: new Date().toISOString(),
        admin: req.admin?.username || 'admin',
      }],
    },
  });

  if (updated.userId) {
    let newCourseId = newBatch.courseId;
    if (!newCourseId) {
      const title = newBatch.program ? `${newBatch.program} Internship` : 'Full Stack Web Development Internship';
      let course = await prisma.course.findFirst({ where: { title } });
      if (!course) course = await prisma.course.findFirst({ orderBy: { createdAt: 'asc' } });
      if (course) newCourseId = course.id;
    }
    if (newCourseId) {
      const newMentorId = newBatchMentor?.mentorId || updated.mentorId;
      await prisma.enrollment.upsert({
        where: { userId_courseId: { userId: updated.userId, courseId: newCourseId } },
        create: {
          userId: updated.userId,
          courseId: newCourseId,
          batchId: newBatchId,
          mentorId: newMentorId,
          status: 'approved',
          internId: updated.applicantId,
          approvedAt: new Date(),
        },
        update: {
          batchId: newBatchId,
          mentorId: newMentorId || undefined,
        },
      });
    }
  }

  broadcast('update-applicant', updated);
  if (oldBatchRecord) broadcast('update-batch', { batchId: oldBatchRecord.batchId });
  broadcast('update-batch', { batchId: newBatch.batchId });
  io.emit('enrollment-sync', { type: 'enrolled' });

  res.json({ applicant: updated, batch: newBatch });
});

app.post('/api/enrolled/:id/change-mentor', adminAuth, async (req, res) => {
  const { newMentorId } = req.body;
  if (!newMentorId) return res.status(400).json({ error: 'newMentorId is required' });

  const applicant = await prisma.application.findUnique({ where: { applicantId: req.params.id } });
  if (!applicant) return res.status(404).json({ error: 'Applicant not found' });

  const batch = await prisma.batch.findUnique({
    where: { batchId: applicant.batchId },
    include: { mentors: true },
  });
  if (!batch) return res.status(404).json({ error: 'Batch not found' });

  const oldBm = batch.mentors.find(bm => bm.mentorId === applicant.mentorId);
  const newBm = batch.mentors.find(bm => bm.mentorId === newMentorId);
  if (!newBm) return res.status(404).json({ error: 'New mentor not found in batch' });

  if (oldBm) {
    await prisma.batchMentor.update({
      where: { id: oldBm.id },
      data: { assignedCount: Math.max(0, (oldBm.assignedCount || 0) - 1) },
    });
  }
  await prisma.batchMentor.update({
    where: { id: newBm.id },
    data: { assignedCount: (newBm.assignedCount || 0) + 1 },
  });

  const [oldMentor, newMentor] = await Promise.all([
    oldBm ? prisma.user.findUnique({ where: { id: oldBm.mentorId } }) : null,
    prisma.user.findUnique({ where: { id: newMentorId } }),
  ]);

  const currentHistory = Array.isArray(applicant.statusHistory) ? applicant.statusHistory : [];
  const updated = await prisma.application.update({
    where: { applicantId: req.params.id },
    data: {
      mentorId: newMentorId,
      statusHistory: [...currentHistory, {
        status: 'mentor-changed',
        note: `Mentor changed from ${oldMentor?.name || 'none'} to ${newMentor?.name}`,
        timestamp: new Date().toISOString(),
        admin: req.admin?.username || 'admin',
      }],
    },
  });

  if (updated.userId) {
    await prisma.enrollment.updateMany({
      where: { userId: updated.userId },
      data: { mentorId: newMentorId },
    });
  }

  broadcast('update-applicant', updated);
  broadcast('update-batch', { batchId: batch.batchId });
  io.emit('enrollment-sync', { type: 'intern-assigned' });
  res.json({ applicant: updated, batch: { batchId: batch.batchId, name: batch.name } });
});

app.post('/api/enrolled/:id/remove', adminAuth, async (req, res) => {
  const applicant = await prisma.application.findUnique({ where: { applicantId: req.params.id } });
  if (!applicant) return res.status(404).json({ error: 'Applicant not found' });

  const batch = applicant.batchId ? await prisma.batch.findUnique({
    where: { batchId: applicant.batchId },
    include: { mentors: true },
  }) : null;

  if (applicant.mentorId && batch) {
    await prisma.batchMentor.updateMany({
      where: { batchId: batch.id, mentorId: applicant.mentorId, assignedCount: { gt: 0 } },
      data: { assignedCount: { decrement: 1 } },
    });
  }

  const currentHistory = Array.isArray(applicant.statusHistory) ? applicant.statusHistory : [];
  const updated = await prisma.application.update({
    where: { applicantId: req.params.id },
    data: {
      batchId: null,
      mentorId: null,
      status: 'new',
      statusHistory: [...currentHistory, {
        status: 'removed',
        note: `Enrollment removed from batch ${batch?.name || 'unknown'}`,
        timestamp: new Date().toISOString(),
        admin: req.admin?.username || 'admin',
      }],
    },
  });

  if (updated.userId) {
    await prisma.enrollment.updateMany({
      where: { userId: updated.userId },
      data: { status: 'removed' },
    });
  }

  broadcast('update-applicant', updated);
  if (batch) broadcast('update-batch', { batchId: batch.batchId });
  io.emit('enrollment-sync', { type: 'status-changed' });
  res.json({ applicant: updated, batch });
});

app.post('/api/enrolled/:id/suspend', adminAuth, async (req, res) => {
  const applicant = await prisma.application.findUnique({ where: { applicantId: req.params.id } });
  if (!applicant) return res.status(404).json({ error: 'Applicant not found' });
  if (applicant.status !== 'enrolled') return res.status(400).json({ error: 'Applicant is not currently enrolled' });

  const currentHistory = Array.isArray(applicant.statusHistory) ? applicant.statusHistory : [];
  const updated = await prisma.application.update({
    where: { applicantId: req.params.id },
    data: {
      status: 'suspended',
      statusHistory: [...currentHistory, {
        status: 'suspended',
        note: 'Access suspended',
        timestamp: new Date().toISOString(),
        admin: req.admin?.username || 'admin',
      }],
    },
  });

  if (applicant.userId) {
    await prisma.user.update({ where: { id: applicant.userId }, data: { status: 'suspended' } }).catch(() => {});
    await prisma.enrollment.updateMany({
      where: { userId: applicant.userId },
      data: { status: 'suspended' },
    });
  }

  broadcast('update-applicant', updated);
  io.emit('enrollment-sync', { type: 'status-changed' });
  res.json({ applicant: updated });
});

app.post('/api/enrolled/:id/reactivate', adminAuth, async (req, res) => {
  const applicant = await prisma.application.findUnique({ where: { applicantId: req.params.id } });
  if (!applicant) return res.status(404).json({ error: 'Applicant not found' });
  if (applicant.status !== 'suspended') return res.status(400).json({ error: 'Applicant is not suspended' });

  const currentHistory = Array.isArray(applicant.statusHistory) ? applicant.statusHistory : [];
  const updated = await prisma.application.update({
    where: { applicantId: req.params.id },
    data: {
      status: 'enrolled',
      statusHistory: [...currentHistory, {
        status: 'reactivated',
        note: 'Access reactivated',
        timestamp: new Date().toISOString(),
        admin: req.admin?.username || 'admin',
      }],
    },
  });

  if (applicant.userId) {
    await prisma.user.update({ where: { id: applicant.userId }, data: { status: 'active' } }).catch(() => {});
    await prisma.enrollment.updateMany({
      where: { userId: applicant.userId },
      data: { status: 'approved' },
    });
  }

  broadcast('update-applicant', updated);
  io.emit('enrollment-sync', { type: 'status-changed' });
  res.json({ applicant: updated });
});

app.post('/api/enrollment/verify', adminAuth, async (req, res) => {
  const { applicantId } = req.body;
  if (!applicantId) return res.status(400).json({ error: 'applicantId is required' });

  const applicant = await prisma.application.findUnique({ where: { applicantId } });
  if (!applicant) return res.status(404).json({ error: 'Applicant not found' });

  const checks = { applicantStatus: false, batchRecord: false, mentorAssignment: false, lmsRecord: 'not-applicable' };

  checks.applicantStatus = applicant.status === 'enrolled';
  checks.batchRecord = !!(applicant.batchId);
  checks.mentorAssignment = !!applicant.mentorId;

  let userExists = false;
  if (applicant.userId) {
    const user = await prisma.user.findUnique({ where: { id: applicant.userId } });
    userExists = !!user;
  }
  checks.lmsRecord = userExists ? 'verified' : 'user-not-found';

  const allPassed = checks.applicantStatus && checks.batchRecord && checks.mentorAssignment && checks.lmsRecord === 'verified';
  res.json({ verified: allPassed, checks });
});

// --- ADMIN INTERN DIRECTORY ---

app.get('/api/admin/interns', adminAuth, async (req, res) => {
  const interns = await prisma.user.findMany({
    where: { role: 'intern' },
    orderBy: { createdAt: 'desc' },
  });
  res.json(interns);
});

app.get('/api/admin/interns/search', adminAuth, async (req, res) => {
  const { q, status } = req.query;
  const where = { role: 'intern' };
  if (q) {
    where.OR = [
      { name: { contains: q, mode: 'insensitive' } },
      { email: { contains: q, mode: 'insensitive' } },
      { applicantId: { contains: q, mode: 'insensitive' } },
    ];
  }
  if (status) where.status = status;
  const interns = await prisma.user.findMany({ where, orderBy: { createdAt: 'desc' } });
  res.json(interns);
});

app.get('/api/admin/interns/courses', adminAuth, async (req, res) => {
  const courses = await prisma.course.findMany({ orderBy: { createdAt: 'desc' } });
  res.json(courses);
});

app.get('/api/admin/interns/mentors', adminAuth, async (req, res) => {
  const mentors = await prisma.user.findMany({
    where: { role: 'mentor' },
    select: { id: true, name: true, email: true, staffId: true, phone: true },
    orderBy: { name: 'asc' },
  });
  res.json(mentors);
});

app.get('/api/admin/interns/:id', adminAuth, async (req, res) => {
  const user = await prisma.user.findUnique({ where: { id: req.params.id } });
  if (!user) return res.status(404).json({ error: 'Intern not found' });
  res.json(user);
});

app.patch('/api/admin/interns/:id', adminAuth, async (req, res) => {
  const { name, email, phone, status } = req.body;
  const updateData = {};
  if (name !== undefined) updateData.name = name;
  if (email !== undefined) updateData.email = email;
  if (phone !== undefined) updateData.phone = phone;
  if (status !== undefined) updateData.status = status;
  const user = await prisma.user.update({
    where: { id: req.params.id },
    data: updateData,
  }).catch(() => null);
  if (!user) return res.status(404).json({ error: 'Intern not found' });
  res.json(user);
});

app.post('/api/admin/interns/:id/assign-batch', adminAuth, async (req, res) => {
  const { batchId } = req.body;
  if (!batchId) return res.status(400).json({ error: 'batchId is required' });
  const user = await prisma.user.findUnique({ where: { id: req.params.id } });
  if (!user) return res.status(404).json({ error: 'Intern not found' });

  const batch = await prisma.batch.findUnique({ where: { id: batchId } });
  if (!batch) return res.status(404).json({ error: 'Batch not found' });

  if (user.applicantId) {
    await prisma.application.update({
      where: { applicantId: user.applicantId },
      data: { batchId: batch.batchId },
    });
  }

  let courseId = batch.courseId;
  if (!courseId) {
    const title = batch.program ? `${batch.program} Internship` : 'Full Stack Web Development Internship';
    let course = await prisma.course.findFirst({ where: { title } });
    if (!course) course = await prisma.course.findFirst({ orderBy: { createdAt: 'asc' } });
    if (!course) {
      course = await prisma.course.create({
        data: { title, description: `Auto-created for batch ${batch.name}` },
      });
    }
    courseId = course.id;
    if (courseId) {
      await prisma.batch.update({
        where: { id: batch.id },
        data: { courseId },
      });
    }
  }

  if (courseId) {
    const application = user.applicantId ? await prisma.application.findUnique({
      where: { applicantId: user.applicantId },
    }) : null;

    await prisma.enrollment.upsert({
      where: { userId_courseId: { userId: user.id, courseId } },
      create: {
        userId: user.id,
        courseId,
        batchId: batch.batchId,
        mentorId: application?.mentorId || null,
        status: 'approved',
        internId: user.applicantId,
        approvedAt: new Date(),
      },
      update: {
        batchId: batch.batchId,
        mentorId: application?.mentorId || undefined,
      },
    });
  }

  io.emit('enrollment-sync', { type: 'intern-assigned' });
  res.json({ success: true });
});

app.post('/api/admin/interns/:id/assign-mentor', adminAuth, async (req, res) => {
  const { mentorId } = req.body;
  if (!mentorId) return res.status(400).json({ error: 'mentorId is required' });
  const user = await prisma.user.findUnique({ where: { id: req.params.id } });
  if (!user) return res.status(404).json({ error: 'Intern not found' });

  if (user.applicantId) {
    await prisma.application.update({
      where: { applicantId: user.applicantId },
      data: { mentorId },
    });
  }

  const updated = await prisma.enrollment.updateMany({
    where: { userId: user.id },
    data: { mentorId },
  });

  io.emit('enrollment-sync', { type: 'intern-assigned' });
  res.json({ success: true, enrollmentUpdated: updated.count > 0 });
});

app.post('/api/admin/interns/:id/suspend', adminAuth, async (req, res) => {
  const user = await prisma.user.update({
    where: { id: req.params.id },
    data: { status: 'suspended' },
  }).catch(() => null);
  if (!user) return res.status(404).json({ error: 'Intern not found' });
  if (user.applicantId) {
    await prisma.application.update({
      where: { applicantId: user.applicantId },
      data: { status: 'suspended' },
    }).catch(() => {});
  }
  res.json({ success: true });
});

app.post('/api/admin/interns/:id/reactivate', adminAuth, async (req, res) => {
  const user = await prisma.user.update({
    where: { id: req.params.id },
    data: { status: 'active' },
  }).catch(() => null);
  if (!user) return res.status(404).json({ error: 'Intern not found' });
  if (user.applicantId) {
    await prisma.application.update({
      where: { applicantId: user.applicantId },
      data: { status: 'enrolled' },
    }).catch(() => {});
  }
  res.json({ success: true });
});

app.post('/api/admin/interns/:id/remove', adminAuth, async (req, res) => {
  const user = await prisma.user.findUnique({ where: { id: req.params.id } });
  if (!user) return res.status(404).json({ error: 'Intern not found' });
  if (user.applicantId) {
    await prisma.application.update({
      where: { applicantId: user.applicantId },
      data: { userId: null, batchId: null, mentorId: null, status: 'new' },
    }).catch(() => {});
  }
  await prisma.user.delete({ where: { id: req.params.id } });
  res.json({ success: true });
});

// --- PASSWORD ---

app.post('/api/applicants/:id/password', adminAuth, async (req, res) => {
  try {
    const { id } = req.params;
    const { password } = req.body;
    if (!password || password.length < 6) return res.status(400).json({ message: 'Password must be at least 6 characters' });

    const applicant = await prisma.application.findUnique({ where: { applicantId: id } });
    if (!applicant) return res.status(404).json({ message: 'Applicant not found' });

    const hashedPassword = bcrypt.hashSync(password, 10);

    if (applicant.userId) {
      await prisma.user.update({
        where: { id: applicant.userId },
        data: { password: hashedPassword },
      });
    } else {
      await prisma.user.create({
        data: {
          name: applicant.fullName,
          email: applicant.email,
          password: hashedPassword,
          role: 'intern',
          phone: applicant.phone || '',
          applicantId: applicant.applicantId,
        },
      });
    }

    await prisma.application.update({
      where: { applicantId: id },
      data: { passwordSet: true },
    });

    const updated = await prisma.application.findUnique({ where: { applicantId: id } });
    broadcast('update-applicant', updated);
    res.json({ success: true, password, applicantId: id });
  } catch (err) {
    console.error('Assign password error:', err);
    res.status(500).json({ message: err.message });
  }
});

app.post('/api/mentors/:staffId/password', adminAuth, async (req, res) => {
  try {
    const { staffId } = req.params;
    const { password } = req.body;
    if (!password || password.length < 6) return res.status(400).json({ message: 'Password must be at least 6 characters' });

    const mentor = await prisma.user.findFirst({
      where: { staffId, role: 'mentor' },
    });
    if (!mentor) return res.status(404).json({ message: 'Mentor not found' });

    const hashedPassword = bcrypt.hashSync(password, 10);
    await prisma.user.update({
      where: { id: mentor.id },
      data: { password: hashedPassword },
    });

    broadcast('data-changed', { file: 'mentors' });
    res.json({ success: true, password, staffId });
  } catch (err) {
    console.error('Mentor password error:', err);
    res.status(500).json({ message: err.message });
  }
});

// --- INVITE ---

app.post('/api/invite/prepare', adminAuth, async (req, res) => {
  try {
    const { email, name, role, identifier, course, phone, password } = req.body;
    if (!email || !name) return res.status(400).json({ error: 'Email and name are required' });
    if (!password) return res.status(400).json({ error: 'Password is required' });

    const existing = await prisma.user.findFirst({ where: { email } }).catch(() => null);
    if (existing) return res.status(409).json({ error: 'User with this email already exists' });

    const hashedPassword = bcrypt.hashSync(password, 10);
    const user = await prisma.user.create({
      data: {
        name,
        email,
        password: hashedPassword,
        role: role || 'intern',
        phone: phone || '',
        staffId: role === 'mentor' ? await nextMentorStaffId() : null,
        applicantId: identifier || null,
      },
    });

    res.json({ success: true, userId: user.id, email: user.email });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.post('/api/invite/deliver', adminAuth, async (req, res) => {
  try {
    const { email, method, password } = req.body;
    if (!email || !method || !password) return res.status(400).json({ error: 'Email, method and password are required' });

    const user = await prisma.user.findFirst({ where: { email } });
    if (!user) return res.status(404).json({ error: 'User not found. Call prepare first.' });

    res.json({ success: true, message: `Invite ready for ${email} via ${method}` });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// --- ADMIN UPDATE PASSWORD ---

app.post('/api/admin/update-password', adminAuth, async (req, res) => {
  try {
    const { userId, newPassword } = req.body;
    if (!userId || !newPassword) return res.status(400).json({ error: 'User ID and new password are required' });

    const user = await prisma.user.findUnique({ where: { id: userId } });
    if (!user) return res.status(404).json({ error: 'User not found' });

    const hashedPassword = bcrypt.hashSync(newPassword, 10);
    await prisma.user.update({
      where: { id: userId },
      data: { password: hashedPassword },
    });

    if (user.applicantId) {
      await prisma.application.update({
        where: { applicantId: user.applicantId },
        data: { passwordSet: true },
      });
    }

    res.json({ success: true, message: 'Password updated successfully' });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// --- MENTORS POOL ---

app.get('/api/mentors', adminAuth, async (req, res) => {
  const mentors = await prisma.user.findMany({
    where: { role: 'mentor' },
    select: {
      id: true, name: true, email: true, phone: true, staffId: true, status: true,
      description: true, profession: true, fieldOfStudy: true, keySkills: true,
      createdAt: true,
      batchMentors: {
        include: { batch: { select: { id: true, batchId: true, name: true, program: true, status: true } } },
      },
    },
    orderBy: { createdAt: 'desc' },
  });

  const enriched = mentors.map(m => {
    const totalAssigned = m.batchMentors.reduce((sum, bm) => sum + bm.assignedCount, 0);
    const maxCapacity = m.batchMentors.length > 0 ? Math.max(...m.batchMentors.map(bm => bm.capacity)) : (m.capacity || 10);
    const firstBatch = m.batchMentors[0]?.batch || null;
    return {
      id: m.id,
      mentorId: m.id,
      staffId: m.staffId,
      name: m.name,
      email: m.email,
      phone: m.phone || '',
      status: m.status,
      description: m.description,
      profession: m.profession,
      fieldOfStudy: m.fieldOfStudy,
      keySkills: m.keySkills,
      capacity: maxCapacity,
      assignedCount: totalAssigned,
      batchId: firstBatch?.batchId || null,
      batchName: firstBatch?.name || null,
      assignedBatches: m.batchMentors.map(bm => ({
        id: bm.batch.id,
        batchId: bm.batch.batchId,
        name: bm.batch.name,
        program: bm.batch.program,
        status: bm.batch.status,
        internCount: bm.assignedCount,
        capacity: bm.capacity,
      })),
      passwordSet: true,
    };
  });

  res.json(enriched);
});

app.post('/api/mentors', adminAuth, async (req, res) => {
  const { name, email, phone, password, description, profession, fieldOfStudy, keySkills } = req.body;
  if (!name || !name.trim()) return res.status(400).json({ error: 'Mentor name is required' });

  const existing = await prisma.user.findFirst({ where: { email, role: 'mentor' } });
  if (existing) return res.status(400).json({ error: 'Mentor with this email already exists' });

  const staffId = await nextMentorStaffId();
  const tempPassword = password || generateTempPassword();
  const hashedPassword = bcrypt.hashSync(tempPassword, 10);

  const user = await prisma.user.create({
    data: {
      name: name.trim(),
      email: email || '',
      phone: phone || '',
      password: hashedPassword,
      role: 'mentor',
      staffId,
      description: description || null,
      profession: profession || null,
      fieldOfStudy: fieldOfStudy || null,
      keySkills: keySkills || null,
    },
  });

  broadcast('data-changed', { file: 'mentors' });
  io.emit('enrollment-sync', { type: 'intern-assigned' });
  res.status(201).json({
    id: user.id,
    mentorId: user.id,
    staffId: user.staffId,
    name: user.name,
    email: user.email,
    phone: user.phone || '',
    description: user.description,
    profession: user.profession,
    fieldOfStudy: user.fieldOfStudy,
    keySkills: user.keySkills,
    passwordSet: true,
    _autoPassword: tempPassword,
  });
});

app.put('/api/mentors/:id', adminAuth, async (req, res) => {
  const { id } = req.params;
  const { name, email, phone, description, profession, fieldOfStudy, keySkills } = req.body;

  const updateData = {};
  if (name !== undefined) updateData.name = name;
  if (email !== undefined) updateData.email = email;
  if (phone !== undefined) updateData.phone = phone;
  if (description !== undefined) updateData.description = description;
  if (profession !== undefined) updateData.profession = profession;
  if (fieldOfStudy !== undefined) updateData.fieldOfStudy = fieldOfStudy;
  if (keySkills !== undefined) updateData.keySkills = keySkills;

  const user = await prisma.user.update({
    where: { id },
    data: updateData,
  }).catch(() => null);

  if (!user) return res.status(404).json({ error: 'Mentor not found' });
  res.json(user);
});

app.delete('/api/mentors/:mentorId', adminAuth, async (req, res) => {
  const { mentorId } = req.params;

  const mentor = await prisma.user.findUnique({
    where: { id: mentorId },
    include: { batchMentors: { select: { assignedCount: true } } },
  });
  if (!mentor) return res.status(404).json({ error: 'Mentor not found' });

  const totalAssigned = mentor.batchMentors.reduce((sum, bm) => sum + bm.assignedCount, 0);
  if (totalAssigned > 0) {
    return res.status(400).json({ error: `Cannot delete mentor with ${totalAssigned} assigned intern(s). Reassign them first.` });
  }

  await prisma.batchMentor.deleteMany({ where: { mentorId } });
  await prisma.user.delete({ where: { id: mentorId } });

  broadcast('data-changed', { file: 'mentors' });
  io.emit('enrollment-sync', { type: 'intern-assigned' });
  res.json({ success: true });
});

app.post('/api/mentors/:id/reset-password', adminAuth, async (req, res) => {
  const { id } = req.params;
  const mentor = await prisma.user.findUnique({ where: { id, role: 'mentor' } });
  if (!mentor) return res.status(404).json({ error: 'Mentor not found' });

  const tempPassword = generateTempPassword();
  const hashedPassword = bcrypt.hashSync(tempPassword, 10);

  await prisma.user.update({
    where: { id },
    data: { password: hashedPassword },
  });

  res.json({ success: true, password: tempPassword, staffId: mentor.staffId });
});

// --- MESSAGES (Contact Messages) ---

app.get('/api/messages', adminAuth, async (req, res) => {
  const messages = await prisma.contactMessage.findMany({
    orderBy: { createdAt: 'desc' },
  });
  res.json(messages);
});

app.post('/api/messages', async (req, res) => {
  const { name, email, projectType, message } = req.body;
  if (!name || !email || !message) return res.status(400).json({ error: 'Name, email, and message are required' });

  const msg = await prisma.contactMessage.create({
    data: {
      name,
      email,
      projectType: projectType || '',
      message,
      read: false,
    },
  });

  broadcast('new-message', msg);
  res.status(201).json(msg);
});

app.patch('/api/messages/:id', adminAuth, async (req, res) => {
  const msg = await prisma.contactMessage.findUnique({ where: { id: req.params.id } });
  if (!msg) return res.status(404).json({ error: 'Message not found' });

  const updated = await prisma.contactMessage.update({
    where: { id: req.params.id },
    data: { read: true },
  });

  res.json(updated);
});

// --- LMS Routes (mounted after applicant-portal routes) ---
app.use('/api/auth', authRoutes);
app.use('/api/courses', courseRoutes);
app.use('/api/courses', courseWeekRoutes);
app.use('/api/projects', projectRoutes);
app.use('/api/discussions', discussionRoutes);
app.use('/api/certificates', certificateRoutes);
app.use('/api/feedback', feedbackRoutes);
app.use('/api/notifications', notificationRoutes);
app.use('/api/notifications', notificationReadRoutes);
app.use('/api/mentor', mentorRoutes);
app.use('/api/intern', internRoutes);
app.use('/api/payments', paymentRoutes);
app.use('/api/messages', messageRoutes);
app.use('/api/curriculum', curriculumRoutes);
app.use('/api/mentor', internManagementRoutes);
app.use('/api/admin/certificate-templates', certificateTemplateRoutes);
app.use('/api/enrollments', enrollmentRoutes);
app.use('/api/admin/interns', adminInternRoutes);
app.use('/api/admin/dashboard', adminDashboardRoutes);
app.use('/api/admin', adminManagementRoutes);
app.use('/api/admin/deletion-requests', deletionRequestRoutes);
app.use('/api/analytics', analyticsRoutes);
app.use('/api/announcements', announcementRoutes);
app.use('/api/discussions', batchDiscussionRoutes);
app.use('/api/roles', roleRoutes);
app.use('/api/form-builder', formBuilderRoutes);
app.post('/api/ai/chat', chatWithAI);
app.post('/api/chat', chatWithAI);

// --- Internal sync bridge (no-op — same server, Socket.IO used directly) ---
app.post('/api/internal/sync-broadcast', express.json(), (req, res) => {
  const { type, userIds } = req.body;
  console.log(`[sync-broadcast] Received type=${type} — same server, emitting via Socket.IO`);
  if (!type) return res.status(400).json({ error: 'type required' });
  const payload = { type };
  if (userIds?.length) {
    userIds.forEach(uid => io.to(`user:${uid}`).emit('enrollment-sync', { ...payload, userId: uid }));
  } else {
    io.emit('enrollment-sync', payload);
  }
  res.json({ ok: true });
});

// --- Health ---
app.get('/api/health', (req, res) => res.json({ status: 'ok' }));

// --- SSE endpoint ---
app.get('/events', (req, res) => {
  res.writeHead(200, {
    'Content-Type': 'text/event-stream',
    'Cache-Control': 'no-cache',
    Connection: 'keep-alive',
  });
  res.write(': connected\n\n');
  sseClients.push(res);
  req.on('close', () => {
    sseClients = sseClients.filter(c => c !== res);
  });
});

// --- Serve pages ---
app.get('/apply', (req, res) => res.sendFile(path.join(__dirname, '..', 'public', 'apply.html')));
app.get('/admin', (req, res) => res.sendFile(path.join(__dirname, '..', 'public', 'admin.html')));

// --- Error handlers ---
app.use((req, res) => {
  res.status(404).json({ error: `Route not found: ${req.method} ${req.originalUrl}` });
});

app.use((err, req, res, _next) => {
  console.error('Unhandled error:', err);
  if (!res.headersSent) res.status(500).json({ error: err.message || 'Internal server error' });
});

// --- Startup ---
async function recomputeBatchMentorCounts() {
  try {
    const batchMentors = await prisma.batchMentor.findMany({
      include: { batch: { select: { id: true, batchId: true } } },
    });
    for (const bm of batchMentors) {
      const realCount = await prisma.enrollment.count({
        where: {
          batchId: { in: [bm.batch.batchId, bm.batch.id].filter(Boolean) },
          status: { in: ['active', 'approved'] },
        },
      });
      if (bm.assignedCount !== realCount) {
        await prisma.batchMentor.update({
          where: { id: bm.id },
          data: { assignedCount: realCount },
        });
        console.log(`[startup] Fixed BatchMentor ${bm.id}: ${bm.assignedCount} → ${realCount}`);
      }
    }
    console.log(`[startup] Recomputed assignedCount for ${batchMentors.length} BatchMentor records`);
  } catch (err) {
    console.error('[startup] Failed to recompute BatchMentor counts:', err.message);
  }
}

async function fixStaleEnrollmentStatuses() {
  try {
    const result = await prisma.enrollment.updateMany({
      where: { status: 'active', approvedAt: null },
      data: { status: 'applied' },
    });
    if (result.count > 0) {
      console.log(`[startup] Fixed ${result.count} stale enrollment(s): 'active' → 'applied' (no approvedAt)`);
    }
  } catch (err) {
    console.error('[startup] Failed to fix stale enrollment statuses:', err.message);
  }
}

try {
  await prisma.$connect();
  console.log('PostgreSQL connected via Prisma');
  await fixStaleEnrollmentStatuses();
  await recomputeBatchMentorCounts();
  httpServer.listen(PORT, () => {
    console.log(`Unified Platform running on http://localhost:${PORT}`);
    console.log(`  Admin:   http://localhost:${PORT}/admin`);
    console.log(`  Apply:   http://localhost:${PORT}/apply`);
    console.log(`  LMS API: http://localhost:${PORT}/api`);
  });
} catch (error) {
  console.error('Failed to start server:', error.message);
  process.exit(1);
}
