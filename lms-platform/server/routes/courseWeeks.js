import express from 'express';
import { authenticate } from '../middleware/auth.js';
import { prisma } from '../config/db.js';

const router = express.Router();

router.get('/:id/weeks', authenticate, async (req, res) => {
  try {
    const weeks = await prisma.week.findMany({
      where: { courseId: req.params.id, status: req.user.role === 'mentor' ? undefined : { not: 'draft' } },
      orderBy: { order: 'asc' },
      include: {
        topics: { orderBy: { order: 'asc' } },
        resources: true,
        liveSessions: true,
      },
    });
    res.json(weeks);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

export default router;
