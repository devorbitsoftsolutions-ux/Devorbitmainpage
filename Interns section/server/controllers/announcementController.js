import { prisma } from '../config/db.js'

export const getAnnouncements = async (req, res) => {
  try {
    const { batchId } = req.params
    const announcements = await prisma.announcement.findMany({
      where: { batchId },
      orderBy: [{ pinned: 'desc' }, { createdAt: 'desc' }],
      include: { author: { select: { id: true, name: true, role: true } } },
    })
    res.json(announcements)
  } catch (error) {
    res.status(500).json({ message: error.message })
  }
}

export const createAnnouncement = async (req, res) => {
  try {
    const { batchId } = req.params
    const { title, content, pinned, scheduledAt } = req.body

    const batch = await prisma.batch.findUnique({ where: { id: batchId } })
    if (!batch) return res.status(404).json({ message: 'Batch not found' })

    const announcement = await prisma.announcement.create({
      data: {
        batchId,
        authorId: req.user.id,
        title,
        content,
        pinned: pinned || false,
        scheduledAt: scheduledAt ? new Date(scheduledAt) : null,
      },
      include: { author: { select: { id: true, name: true, role: true } } },
    })

    // Notify all enrolled interns
    const enrollments = await prisma.enrollment.findMany({
      where: { batchId, status: 'approved' },
      select: { userId: true },
    })
    const notifications = enrollments.map(e => ({
      userId: e.userId,
      type: 'announcement',
      message: `New announcement: ${title}`,
      senderId: req.user.id,
    }))
    if (notifications.length > 0) {
      await prisma.notification.createMany({ data: notifications })
    }

    // Emit via Socket.IO
    const io = req.app.get('io')
    if (io) {
      io.to(`batch:${batchId}`).emit('announcement-created', announcement)
      enrollments.forEach(e => {
        io.to(`user:${e.userId}`).emit('notification', { type: 'announcement', message: `New announcement: ${title}` })
      })
    }

    res.status(201).json(announcement)
  } catch (error) {
    res.status(500).json({ message: error.message })
  }
}

export const updateAnnouncement = async (req, res) => {
  try {
    const { id } = req.params
    const { title, content, pinned, scheduledAt } = req.body
    const existing = await prisma.announcement.findUnique({ where: { id } })
    if (!existing) return res.status(404).json({ message: 'Announcement not found' })

    const updated = await prisma.announcement.update({
      where: { id },
      data: {
        ...(title !== undefined && { title }),
        ...(content !== undefined && { content }),
        ...(pinned !== undefined && { pinned }),
        ...(scheduledAt !== undefined && { scheduledAt: scheduledAt ? new Date(scheduledAt) : null }),
      },
      include: { author: { select: { id: true, name: true, role: true } } },
    })
    res.json(updated)
  } catch (error) {
    res.status(500).json({ message: error.message })
  }
}

export const deleteAnnouncement = async (req, res) => {
  try {
    const { id } = req.params
    const existing = await prisma.announcement.findUnique({ where: { id } })
    if (!existing) return res.status(404).json({ message: 'Announcement not found' })

    await prisma.announcement.delete({ where: { id } })
    res.json({ message: 'Announcement deleted' })
  } catch (error) {
    res.status(500).json({ message: error.message })
  }
}

export const togglePin = async (req, res) => {
  try {
    const { id } = req.params
    const existing = await prisma.announcement.findUnique({ where: { id } })
    if (!existing) return res.status(404).json({ message: 'Announcement not found' })

    const updated = await prisma.announcement.update({
      where: { id },
      data: { pinned: !existing.pinned },
      include: { author: { select: { id: true, name: true, role: true } } },
    })
    res.json(updated)
  } catch (error) {
    res.status(500).json({ message: error.message })
  }
}
