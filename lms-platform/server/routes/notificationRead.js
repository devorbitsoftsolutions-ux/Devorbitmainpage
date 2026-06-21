import express from 'express';
import { authenticate } from '../middleware/auth.js';
import { prisma } from '../config/db.js';

const router = express.Router();

router.patch('/mark-read', authenticate, async (req, res) => {
  try {
    await prisma.notification.updateMany({
      where: { userId: req.user.id, read: false },
      data: { read: true },
    });
    res.json({ ok: true });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

export default router;
