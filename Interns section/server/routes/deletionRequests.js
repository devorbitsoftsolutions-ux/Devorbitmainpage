import express from 'express'
import jwt from 'jsonwebtoken'
import { prisma } from '../config/db.js'

const ADMIN_JWT_SECRET = 'devorbit-admin-secret-2026'

function adminAuth(req, res, next) {
  const header = req.headers.authorization
  if (!header || !header.startsWith('Bearer ')) {
    return res.status(401).json({ message: 'Unauthorized' })
  }
  try {
    req.admin = jwt.verify(header.slice(7), ADMIN_JWT_SECRET)
    next()
  } catch {
    return res.status(401).json({ message: 'Invalid token' })
  }
}

const router = express.Router()

router.get('/', adminAuth, async (req, res) => {
  try {
    const requests = await prisma.deletionRequest.findMany({
      orderBy: { createdAt: 'desc' },
    })
    res.json(requests)
  } catch (e) {
    res.status(500).json({ message: e.message })
  }
})

router.patch('/:id', adminAuth, async (req, res) => {
  try {
    const { id } = req.params
    const { status } = req.body
    if (!['approved', 'rejected'].includes(status)) {
      return res.status(400).json({ message: 'Status must be "approved" or "rejected"' })
    }

    const request = await prisma.deletionRequest.findUnique({ where: { id } })
    if (!request) return res.status(404).json({ message: 'Request not found' })
    if (request.status !== 'pending') {
      return res.status(400).json({ message: `Request is already ${request.status}` })
    }

    if (status === 'approved') {
      const internUser = await prisma.user.findFirst({
        where: { applicantId: request.applicantId },
      })

      if (internUser) {
        const enrollment = await prisma.enrollment.findFirst({
          where: { userId: internUser.id, status: { not: 'removed' } },
          include: { course: true },
        })

        if (enrollment) {
          if (request.type === 'certificate_grant') {
            // Certificate grant: mark eligible, keep enrollment active
            const existingCert = await prisma.certificate.findUnique({
              where: { userId_courseId: { userId: internUser.id, courseId: enrollment.courseId } },
            })

            if (!existingCert) {
              const { v4: uuidv4 } = await import('uuid')
              await prisma.certificate.create({
                data: {
                  userId: internUser.id,
                  courseId: enrollment.courseId,
                  mentorId: request.mentorId,
                  eligibilityStatus: 'eligible',
                  certificateStatus: 'pending',
                  certId: `CERT-${uuidv4().slice(0, 8).toUpperCase()}`,
                  issuedAt: new Date(),
                },
              })
            } else {
              await prisma.certificate.update({
                where: { id: existingCert.id },
                data: { eligibilityStatus: 'eligible', certificateStatus: 'pending', issuedAt: new Date() },
              })
            }

            const io = req.app.locals.io
            if (io) {
              io.to(`user:${internUser.id}`).emit('enrollment-sync', {
                type: 'certificate-granted',
                message: 'Your certificate has been granted. You can now download it.',
              })
            }
          } else {
            // Default: intern_removal — remove enrollment + grant certificate
            await prisma.enrollment.update({
              where: { id: enrollment.id },
              data: { status: 'removed', removedAt: new Date() },
            })

            const existingCert = await prisma.certificate.findUnique({
              where: { userId_courseId: { userId: internUser.id, courseId: enrollment.courseId } },
            })

            if (!existingCert) {
              await prisma.certificate.create({
                data: {
                  userId: internUser.id,
                  courseId: enrollment.courseId,
                  mentorId: request.mentorId,
                  eligibilityStatus: 'eligible',
                  certificateStatus: 'pending',
                  issuedAt: new Date(),
                },
              })
            } else {
              await prisma.certificate.update({
                where: { id: existingCert.id },
                data: { eligibilityStatus: 'eligible', certificateStatus: 'pending', issuedAt: new Date() },
              })
            }

            const io = req.app.locals.io
            if (io) {
              io.to(`user:${internUser.id}`).emit('enrollment-sync', {
                type: 'removed',
                message: 'Your enrollment has been removed and certificate is now available.',
              })
            }
          }
        }
      }

      await prisma.deletionRequest.update({
        where: { id },
        data: { status: 'approved' },
      })
    } else {
      await prisma.deletionRequest.update({
        where: { id },
        data: { status: 'rejected' },
      })
    }

    const updated = await prisma.deletionRequest.findUnique({ where: { id } })
    res.json(updated)
  } catch (e) {
    res.status(500).json({ message: e.message })
  }
})

export default router
