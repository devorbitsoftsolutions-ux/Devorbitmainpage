import { prisma } from '../config/db.js'

export async function checkCourseAccess(req, res, next) {
  try {
    if (req.user.role === 'mentor' || req.user.role === 'admin') return next()

    const courseId = req.params.courseId || req.body.courseId || req.query.courseId
    if (!courseId) return next()

    const enrollment = await prisma.enrollment.findUnique({
      where: { userId_courseId: { userId: req.user.id, courseId } },
    })

    if (!enrollment) {
      return res.status(403).json({ access: 'denied', message: 'You are not authorized to access this course.' })
    }

    if (enrollment.status === 'suspended') {
      return res.status(403).json({ access: 'suspended', message: 'Your access to this course has been temporarily suspended. Please contact your mentor.' })
    }

    if (enrollment.status === 'removed') {
      return res.status(403).json({ access: 'removed', message: 'You are no longer enrolled in this course.' })
    }

    next()
  } catch (error) {
    res.status(500).json({ message: error.message })
  }
}

export async function getAccessStatus(req, res) {
  try {
    const courseId = req.params.courseId
    const enrollment = await prisma.enrollment.findUnique({
      where: { userId_courseId: { userId: req.user.id, courseId } },
    })

    if (!enrollment) {
      return res.json({ status: 'none', message: 'You are not authorized to access this course.' })
    }

    const messages = {
      approved: { status: 'approved', message: 'Access granted' },
      suspended: { status: 'suspended', message: 'Your access to this course has been temporarily suspended. Please contact your mentor.' },
      removed: { status: 'removed', message: 'You are no longer enrolled in this course.' },
    }

    res.json(messages[enrollment.status] || { status: enrollment.status, message: '' })
  } catch (error) {
    res.status(500).json({ message: error.message })
  }
}
