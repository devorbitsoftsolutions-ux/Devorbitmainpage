import { prisma } from '../config/db.js';

export const createPost = async (req, res) => {
  try {
    const courseId = req.body.courseId;
    if (!courseId) return res.status(400).json({ message: 'courseId is required' });
    const { title, body, tags, isAnonymous } = req.body;
    const post = await prisma.discussion.create({
      data: {
        courseId,
        authorId: req.user.id,
        isAnonymous: isAnonymous || false,
        title,
        body,
        tags: tags || [],
      },
    });
    res.status(201).json(post);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

export const getPosts = async (req, res) => {
  try {
    const { courseId, tag, search } = req.query;
    if (!courseId) return res.status(400).json({ message: 'courseId query param required' });
    const where = { courseId };
    if (tag) where.tags = { has: tag };
    if (search) {
      where.OR = [
        { title: { contains: search, mode: 'insensitive' } },
        { body: { contains: search, mode: 'insensitive' } },
      ];
    }
    const posts = await prisma.discussion.findMany({
      where,
      orderBy: { createdAt: 'desc' },
    });
    res.json(posts);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

export const getPost = async (req, res) => {
  try {
    const post = await prisma.discussion.findUnique({ where: { id: req.params.id } });
    if (!post) return res.status(404).json({ message: 'Post not found' });
    res.json(post);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

export const addReply = async (req, res) => {
  try {
    const post = await prisma.discussion.findUnique({ where: { id: req.params.id } });
    if (!post) return res.status(404).json({ message: 'Post not found' });
    const replies = [...post.replies];
    replies.push({ authorId: req.user.id, body: req.body.body, votes: [] });
    const updated = await prisma.discussion.update({
      where: { id: req.params.id },
      data: { replies },
    });
    res.json(updated);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

export const vote = async (req, res) => {
  try {
    const { target, targetId, value } = req.body;
    if (![1, -1].includes(value)) return res.status(400).json({ message: 'Invalid vote value' });
    const post = await prisma.discussion.findUnique({ where: { id: req.params.id } });
    if (!post) return res.status(404).json({ message: 'Post not found' });
    if (target === 'post') {
      const votes = [...post.votes];
      const existing = votes.find(v => v.userId === req.user.id);
      if (existing) existing.value = value;
      else votes.push({ userId: req.user.id, value });
      await prisma.discussion.update({ where: { id: req.params.id }, data: { votes } });
    } else if (target === 'reply') {
      const replies = [...post.replies];
      const reply = replies.find(r => r.id === targetId);
      if (!reply) return res.status(404).json({ message: 'Reply not found' });
      const rv = reply.votes || [];
      const existing = rv.find(v => v.userId === req.user.id);
      if (existing) existing.value = value;
      else rv.push({ userId: req.user.id, value });
      reply.votes = rv;
      await prisma.discussion.update({ where: { id: req.params.id }, data: { replies } });
    }
    res.json({ ok: true });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};
