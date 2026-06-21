import { prisma } from '../config/db.js';

export const getNotifications = async (req, res) => {
  try {
    const notifications = await prisma.notification.findMany({
      where: { userId: req.user.id },
      orderBy: { createdAt: 'desc' },
      take: 50,
    });
    res.json(notifications);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

export const markRead = async (req, res) => {
  try {
    await prisma.notification.update({ where: { id: req.params.id }, data: { read: true } });
    res.json({ message: 'Marked as read' });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

export const markAllRead = async (req, res) => {
  try {
    await prisma.notification.updateMany({
      where: { userId: req.user.id, read: false },
      data: { read: true },
    });
    res.json({ message: 'All marked as read' });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

export const sendMessage = async (req, res) => {
  try {
    const { userIds, message, courseId } = req.body;
    let targets;
    if (userIds === 'all') {
      if (!courseId) return res.status(400).json({ message: 'courseId required to message all' });
      const enrollments = await prisma.enrollment.findMany({
        where: { courseId, status: 'active' },
        include: { user: { select: { id: true } } },
      });
      targets = enrollments.map(e => ({ id: e.user.id }));
    } else {
      targets = userIds.map(id => ({ id }));
    }
    const notifications = targets.map(t => ({
      userId: t.id,
      type: 'message',
      message: `${req.user.name}: ${message}`,
      senderId: req.user.id,
    }));
    await prisma.notification.createMany({ data: notifications });
    res.json({ sent: notifications.length });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

export const getMentorMessages = async (req, res) => {
  try {
    const messages = await prisma.notification.findMany({
      where: { userId: req.user.id, type: 'message' },
      orderBy: { createdAt: 'desc' },
      take: 20,
    });
    res.json(messages);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};
