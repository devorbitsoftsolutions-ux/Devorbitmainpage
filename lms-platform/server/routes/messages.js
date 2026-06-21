import express from 'express';
import { prisma } from '../config/db.js';
import { authenticate } from '../middleware/auth.js';
import upload from '../utils/upload.js';

const router = express.Router();

router.get('/conversation/:contactId', authenticate, async (req, res) => {
  try {
    const userId = req.user.id;
    const contactId = req.params.contactId;
    const messages = await prisma.message.findMany({
      where: {
        OR: [
          { senderId: userId, receiverId: contactId },
          { senderId: contactId, receiverId: userId },
        ],
      },
      orderBy: { createdAt: 'asc' },
      take: 100,
    });
    // Mark as read and record readAt
    const now = new Date();
    await prisma.message.updateMany({
      where: { senderId: contactId, receiverId: userId, read: false },
      data: { read: true, readAt: now },
    });
    // Emit read receipt via Socket.IO
    const io = req.app?.locals?.io;
    if (io) {
      io.to(`user:${contactId}`).emit('messages-read', { conversationWith: userId });
    }
    res.json(messages);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

router.post('/send', authenticate, async (req, res) => {
  try {
    const { receiverId, text } = req.body;
    const message = await prisma.message.create({
      data: { senderId: req.user.id, receiverId, text },
    });
    await prisma.notification.create({
      data: {
        userId: receiverId,
        type: 'message',
        message: `${req.user.name}: ${text.slice(0, 100)}`,
        senderId: req.user.id,
      },
    });
    // Emit via Socket.IO
    const io = req.app?.locals?.io;
    if (io) {
      io.to(`user:${receiverId}`).emit('message-received', message);
    }
    res.status(201).json(message);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

router.post('/send-voice', authenticate, upload.single('voiceNote'), async (req, res) => {
  try {
    const { receiverId } = req.body;
    if (!req.file) return res.status(400).json({ message: 'Voice note file is required' });
    const message = await prisma.message.create({
      data: {
        senderId: req.user.id,
        receiverId,
        text: '🎤 Voice note',
        voiceNoteUrl: req.file.path,
        duration: req.body.duration ? parseFloat(req.body.duration) : null,
      },
    });
    await prisma.notification.create({
      data: {
        userId: receiverId,
        type: 'message',
        message: `${req.user.name} sent a voice note`,
        senderId: req.user.id,
      },
    });
    const io = req.app?.locals?.io;
    if (io) {
      io.to(`user:${receiverId}`).emit('message-received', message);
    }
    res.status(201).json(message);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

router.get('/unread-count', authenticate, async (req, res) => {
  try {
    const count = await prisma.message.count({
      where: { receiverId: req.user.id, read: false },
    });
    res.json({ count });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

router.put('/read/:contactId', authenticate, async (req, res) => {
  try {
    const now = new Date();
    await prisma.message.updateMany({
      where: { senderId: req.params.contactId, receiverId: req.user.id, read: false },
      data: { read: true, readAt: now },
    });
    const io = req.app?.locals?.io;
    if (io) {
      io.to(`user:${req.params.contactId}`).emit('messages-read', { conversationWith: req.user.id });
    }
    res.json({ success: true });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

export default router;
