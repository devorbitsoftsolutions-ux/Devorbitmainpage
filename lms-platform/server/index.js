import express from 'express';
import cors from 'cors';
import dotenv from 'dotenv';
import { createServer } from 'http';
import { Server } from 'socket.io';
import { createAdapter } from '@socket.io/redis-adapter';
import Redis from 'ioredis';
import connectDB from './config/db.js';
import config from './config/index.js';
import { prisma } from './config/db.js';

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
import { deleteSync } from './controllers/enrollmentController.js';
import adminInternRoutes from './routes/adminInterns.js';
import adminDashboardRoutes from './routes/adminDashboard.js';
import adminManagementRoutes from './routes/admin.js';
import analyticsRoutes from './routes/analytics.js';
import announcementRoutes from './routes/announcements.js';
import batchDiscussionRoutes from './routes/batchDiscussions.js';
import { authenticate } from './middleware/auth.js';
import { chatWithAI } from './controllers/chatController.js';

dotenv.config();

const app = express();
const httpServer = createServer(app);
const io = new Server(httpServer, { cors: { origin: config.clientUrls, credentials: true } });
app.locals.io = io;

// Redis adapter for Socket.IO (horizontal scaling)
// Redis adapter for Socket.IO (with timeout fallback)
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

// Stripe webhook needs raw body
app.use('/api/payments/webhook', express.raw({ type: 'application/json' }));

app.use(cors({ origin: config.clientUrls, credentials: true }));
app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true }));
app.use('/uploads', express.static('uploads'));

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
app.use('/api/analytics', analyticsRoutes);
app.use('/api/announcements', announcementRoutes);
app.use('/api/discussions', batchDiscussionRoutes);
app.post('/api/ai/chat', chatWithAI);
app.post('/api/chat', chatWithAI);

// Internal sync bridge — receives notifications from applicant-portal and relays via Socket.IO
// The applicant-portal calls this after admin changes intern/mentor data so the LMS UI updates live.
app.post('/api/internal/sync-broadcast', express.json(), (req, res) => {
  const { type, userIds } = req.body;
  console.log(`[sync-broadcast] Received type=${type} userIds=${JSON.stringify(userIds)} connectedClients=${io.engine?.clientsCount || '?'}`);
  if (!type) return res.status(400).json({ error: 'type required' });
  const payload = { type };
  if (userIds?.length) {
    userIds.forEach(uid => {
      console.log(`[sync-broadcast] Emitting to user:${uid}`);
      io.to(`user:${uid}`).emit('enrollment-sync', { ...payload, userId: uid });
    });
  } else {
    console.log(`[sync-broadcast] Broadcasting to all connected clients`);
    io.emit('enrollment-sync', payload);
  }
  res.json({ ok: true });
});

// Internal endpoint for applicant-portal to trigger full intern deletion on LMS
// Called after admin approves a deletion request — no auth needed (caller is already authenticated)
app.post('/api/internal/delete-intern', express.json(), async (req, res) => {
  const { applicantId } = req.body;
  if (!applicantId) return res.status(400).json({ error: 'applicantId required' });

  try {
    const user = await prisma.user.findUnique({ where: { applicantId } });
    if (!user) return res.status(404).json({ error: 'User not found' });

    // Decrement BatchMentor.assignedCount for active enrollments
    const enrollments = await prisma.enrollment.findMany({
      where: { userId: user.id, status: { in: ['active', 'approved'] } },
    });
    for (const enrollment of enrollments) {
      if (enrollment.mentorId && enrollment.batchId) {
        const bm = await prisma.batchMentor.findFirst({
          where: {
            mentorId: enrollment.mentorId,
            OR: [
              { batch: { batchId: enrollment.batchId } },
              { batch: { id: enrollment.batchId } },
            ],
          },
        });
        if (bm && bm.assignedCount > 0) {
          await prisma.batchMentor.update({
            where: { id: bm.id },
            data: { assignedCount: { decrement: 1 } },
          });
        }
      }
    }

    // Delete all related records
    await prisma.enrollment.deleteMany({ where: { userId: user.id } });
    await prisma.progress.deleteMany({ where: { userId: user.id } });
    await prisma.contentProgress.deleteMany({ where: { userId: user.id } });
    await prisma.quizAttempt.deleteMany({ where: { userId: user.id } });
    await prisma.assignmentSubmission.deleteMany({ where: { userId: user.id } });
    await prisma.project.deleteMany({ where: { userId: user.id } });
    await prisma.certificate.deleteMany({ where: { userId: user.id } });
    await prisma.feedback.deleteMany({ where: { userId: user.id } });
    await prisma.otp.deleteMany({ where: { userId: user.id } });
    await prisma.auditLog.deleteMany({ where: { userId: user.id } });
    await prisma.notification.deleteMany({ where: { userId: user.id } });
    await prisma.discussion.deleteMany({ where: { authorId: user.id } });
    await prisma.message.deleteMany({ where: { OR: [{ senderId: user.id }, { receiverId: user.id }] } });
    await prisma.user.delete({ where: { id: user.id } });

    console.log(`[internal/delete-intern] Deleted LMS user ${applicantId} (${user.email})`);

    // Notify connected clients
    if (io) {
      io.to(`user:${user.id}`).emit('enrollment-sync', {
        type: 'deleted',
        message: 'Your account has been removed.',
      });
    }

    res.json({ success: true, applicantId });
  } catch (error) {
    console.error('[internal/delete-intern] Error:', error.message);
    res.status(500).json({ error: error.message });
  }
});

app.get('/api/health', (req, res) => res.json({ status: 'ok' }));

app.use((err, req, res, next) => {
  console.error(err.stack);
  const status = err.status || 500;
  res.status(status).json({ message: err.message || 'Server error' });
});

// Recompute all BatchMentor.assignedCount from real enrollments on startup
// Fixes stale counts caused by deletes/creates that didn't update the counter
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

// Fix stale enrollment statuses: old code set ALL applicant-portal enrollments to 'active'
// even for unapproved interns. Downgrade 'active' enrollments without approvedAt to 'applied'.
async function fixStaleEnrollmentStatuses() {
  try {
    const result = await prisma.enrollment.updateMany({
      where: {
        status: 'active',
        approvedAt: null,
      },
      data: { status: 'applied' },
    });
    if (result.count > 0) {
      console.log(`[startup] Fixed ${result.count} stale enrollment(s): 'active' → 'applied' (no approvedAt)`);
    }
  } catch (err) {
    console.error('[startup] Failed to fix stale enrollment statuses:', err.message);
  }
}

connectDB().then(async () => {
  await fixStaleEnrollmentStatuses();
  await recomputeBatchMentorCounts();
  httpServer.listen(config.port, () => {
    console.log(`Server running on port ${config.port}`);
  });
});

export { io };
