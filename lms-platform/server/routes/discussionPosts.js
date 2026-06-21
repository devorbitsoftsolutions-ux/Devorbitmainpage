import express from 'express';
import { authenticate } from '../middleware/auth.js';
import { prisma } from '../config/db.js';

const router = express.Router();

router.get('/posts', authenticate, async (req, res) => {
  try {
    const { courseId, sort, tag } = req.query;
    if (!courseId) return res.status(400).json({ message: 'courseId query param required' });
    const where = { courseId };
    if (tag) where.tags = { has: tag };
    const orderBy = sort === '-createdAt' ? { createdAt: 'desc' } : { createdAt: 'desc' };
    const posts = await prisma.discussion.findMany({ where, orderBy, take: 50 });
    res.json(posts);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

router.post('/posts', authenticate, async (req, res) => {
  try {
    const courseId = req.body.courseId;
    if (!courseId) return res.status(400).json({ message: 'courseId is required' });
    const { title, body, tags, isAnonymous } = req.body;
    const post = await prisma.discussion.create({
      data: {
        courseId,
        authorId: req.user.id,
        title, body, tags: tags || [], isAnonymous,
      },
    });
    res.status(201).json(post);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

router.post('/posts/:id/vote', authenticate, async (req, res) => {
  try {
    const post = await prisma.discussion.findUnique({ where: { id: req.params.id } });
    if (!post) return res.status(404).json({ message: 'Post not found' });
    const votes = [...post.votes];
    const existing = votes.find(v => v.userId === req.user.id);
    if (existing) {
      existing.value = existing.value === 1 ? 0 : 1;
    } else {
      votes.push({ userId: req.user.id, value: 1 });
    }
    await prisma.discussion.update({ where: { id: req.params.id }, data: { votes } });
    res.json({
      votes,
      userVoted: votes.some(v => v.userId === req.user.id && v.value === 1),
    });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

router.post('/posts/:id/replies', authenticate, async (req, res) => {
  try {
    const post = await prisma.discussion.findUnique({ where: { id: req.params.id } });
    if (!post) return res.status(404).json({ message: 'Post not found' });
    const replies = [...post.replies];
    replies.push({ authorId: req.user.id, body: req.body.body });
    const updated = await prisma.discussion.update({
      where: { id: req.params.id },
      data: { replies },
    });
    res.json(updated);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

export default router;
