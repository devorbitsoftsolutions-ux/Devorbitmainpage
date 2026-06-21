import { prisma } from '../config/db.js'

export const getMessages = async (req, res) => {
  try {
    const { batchId } = req.params
    const messages = await prisma.discussion.findMany({
      where: { batchId },
      orderBy: { createdAt: 'asc' },
    })
    res.json(messages)
  } catch (error) {
    res.status(500).json({ message: error.message })
  }
}

export const sendMessage = async (req, res) => {
  try {
    const { batchId } = req.params
    const { text } = req.body
    if (!text) return res.status(400).json({ message: 'Text is required' })

    const message = await prisma.discussion.create({
      data: {
        batchId,
        authorId: req.user.id,
        title: '',
        body: text,
        tags: [req.user.name || '', req.user.role || ''],
      },
    })

    const enriched = {
      ...message,
      senderName: req.user.name,
      senderRole: req.user.role,
    }

    const io = req.app.get('io')
    if (io) {
      io.to(`batch:${batchId}`).emit('batch-message', enriched)
    }

    res.status(201).json(enriched)
  } catch (error) {
    res.status(500).json({ message: error.message })
  }
}
