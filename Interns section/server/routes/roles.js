import { Router } from 'express';
import jwt from 'jsonwebtoken';
import prisma from '../config/db.js';

const JWT_SECRET = process.env.JWT_SECRET || 'devorbit-admin-secret-2026';

const router = Router();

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

// Public: active roles only
router.get('/', async (_req, res) => {
  try {
    const roles = await prisma.internshipRole.findMany({
      where: { isActive: true },
      orderBy: { displayOrder: 'asc' },
    });
    res.json(roles);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Admin: all roles
router.get('/all', adminAuth, async (_req, res) => {
  try {
    const roles = await prisma.internshipRole.findMany({
      orderBy: { displayOrder: 'asc' },
    });
    res.json(roles);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Admin: create role
router.post('/', adminAuth, async (req, res) => {
  try {
    const { title, description, iconEmoji, badgeText, displayOrder, isActive } = req.body;
    if (!title || !title.trim()) return res.status(400).json({ error: 'Title is required' });
    const role = await prisma.internshipRole.create({
      data: {
        title: title.trim(),
        description: description || null,
        iconEmoji: iconEmoji || '🚀',
        badgeText: badgeText || 'Open',
        displayOrder: displayOrder ?? 0,
        isActive: isActive ?? true,
      },
    });
    res.status(201).json(role);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Admin: update role
router.put('/:id', adminAuth, async (req, res) => {
  try {
    const { title, description, iconEmoji, badgeText, displayOrder, isActive } = req.body;
    const role = await prisma.internshipRole.update({
      where: { id: req.params.id },
      data: {
        ...(title !== undefined && { title: title.trim() }),
        ...(description !== undefined && { description }),
        ...(iconEmoji !== undefined && { iconEmoji }),
        ...(badgeText !== undefined && { badgeText }),
        ...(displayOrder !== undefined && { displayOrder }),
        ...(isActive !== undefined && { isActive }),
      },
    });
    res.json(role);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Admin: delete role
router.delete('/:id', adminAuth, async (req, res) => {
  try {
    await prisma.internshipRole.delete({ where: { id: req.params.id } });
    res.json({ success: true });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Admin: reorder roles
router.patch('/reorder', adminAuth, async (req, res) => {
  try {
    const { items } = req.body;
    if (!Array.isArray(items)) return res.status(400).json({ error: 'items array required' });
    for (const item of items) {
      await prisma.internshipRole.update({
        where: { id: item.id },
        data: { displayOrder: item.displayOrder },
      });
    }
    res.json({ success: true });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

export default router;
