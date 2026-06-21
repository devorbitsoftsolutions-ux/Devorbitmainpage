import { prisma } from '../config/db.js'

async function getMentorMap(enrollmentMentorIds) {
  const ids = [...new Set(enrollmentMentorIds.filter(Boolean))]
  if (ids.length === 0) return {}
  const mentors = await prisma.user.findMany({
    where: { id: { in: ids } },
    select: { id: true, name: true, email: true },
  })
  return Object.fromEntries(mentors.map(m => [m.id, m]))
}

export const getAllInterns = async (req, res) => {
  try {
    const { status, course, mentor: mentorFilter, certEligible, q } = req.query
    const where = { role: 'intern' }
    if (q) {
      where.OR = [
        { name: { contains: q, mode: 'insensitive' } },
        { email: { contains: q, mode: 'insensitive' } },
      ]
    }
    let users = await prisma.user.findMany({
      where,
      include: {
        enrollments: { include: { course: true } },
      },
      orderBy: { createdAt: 'desc' },
    })

    const userIds = users.map(u => u.id)
    const allProgress = await prisma.progress.findMany({
      where: { userId: { in: userIds } },
    })
    const progressByUser = {}
    for (const p of allProgress) {
      if (!progressByUser[p.userId]) progressByUser[p.userId] = []
      progressByUser[p.userId].push(p)
    }

    const allCerts = await prisma.certificate.findMany({
      where: { userId: { in: userIds } },
    })
    const certsByUser = {}
    for (const c of allCerts) {
      if (!certsByUser[c.userId]) certsByUser[c.userId] = []
      certsByUser[c.userId].push(c)
    }

    const allMentorIds = users.flatMap(u => u.enrollments.map(e => e.mentorId))
    const mentorMap = await getMentorMap(allMentorIds)

    let interns = users.map(u => {
      const latestEnrollment = u.enrollments.sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt))[0]
      const course = latestEnrollment?.course || null
      const mentorId = latestEnrollment?.mentorId || null
      const mentor = mentorId ? (mentorMap[mentorId] || null) : null
      const userProgress = progressByUser[u.id] || []
      const bestProgress = latestEnrollment
        ? userProgress.find(p => p.courseId === latestEnrollment.courseId) || userProgress[0] || null
        : userProgress[0] || null
      const certificate = (certsByUser[u.id]?.[0]) || null
      const totalModules = course?.modules?.length || 0
      const completedModules = bestProgress?.completedModules?.length || 0
      const progressPct = totalModules > 0 ? Math.round((completedModules / totalModules) * 100) : 0
      const lastActivity = [
        ...u.enrollments.map(e => e.updatedAt),
        ...userProgress.map(p => p.updatedAt),
        ...((certsByUser[u.id] || []).map(c => c.updatedAt)),
      ].sort().reverse()[0] || u.updatedAt

      let enrollmentStatus = 'applied'
      if (latestEnrollment) {
        enrollmentStatus = latestEnrollment.status
      }

      return {
        id: u.id,
        name: u.name,
        email: u.email,
        phone: u.phone || '',
        university: u.university || '',
        profilePhoto: u.profilePhoto || '',
        createdAt: u.createdAt,
        lastActivity,
        enrollmentStatus,
        batch: latestEnrollment ? {
          id: latestEnrollment.id,
          courseId: latestEnrollment.courseId,
          batchId: latestEnrollment.batchId,
          status: latestEnrollment.status,
          enrolledAt: latestEnrollment.createdAt,
          approvedAt: latestEnrollment.approvedAt,
          suspendedAt: latestEnrollment.suspendedAt,
          removedAt: latestEnrollment.removedAt,
        } : null,
        course: course ? { id: course.id, title: course.title, program: course.title } : null,
        mentor: mentor ? { id: mentor.id, name: mentor.name, email: mentor.email } : null,
        progress: {
          completedModules,
          totalModules,
          percentage: progressPct,
          quizScores: bestProgress?.quizScores || [],
          projectsSubmitted: bestProgress?.projectsSubmitted || 0,
        },
        certificate: certificate ? {
          id: certificate.id,
          eligibilityStatus: certificate.eligibilityStatus || 'not_eligible',
          certificateStatus: certificate.certificateStatus || 'none',
          certId: certificate.certId || '',
          issuedAt: certificate.issuedAt,
          downloadedAt: certificate.downloadedAt,
        } : null,
        enrollments: u.enrollments.map(e => ({
          id: e.id,
          courseId: e.courseId,
          courseTitle: e.course?.title || '',
          status: e.status,
          mentorName: (mentorMap[e.mentorId]?.name) || '',
          createdAt: e.createdAt,
        })),
      }
    })

    if (status) interns = interns.filter(i => i.enrollmentStatus === status)
    if (course) interns = interns.filter(i => i.course?.id === course || i.course?.title?.toLowerCase().includes(course.toLowerCase()))
    if (mentorFilter) interns = interns.filter(i => i.mentor?.id === mentorFilter || i.mentor?.name?.toLowerCase().includes(mentorFilter.toLowerCase()))
    if (certEligible === 'true') interns = interns.filter(i => i.certificate?.eligibilityStatus === 'eligible' || i.certificate?.eligibilityStatus === 'issued')
    if (certEligible === 'false') interns = interns.filter(i => !i.certificate || i.certificate?.eligibilityStatus === 'not_eligible')

    res.json(interns)
  } catch (error) {
    res.status(500).json({ message: error.message })
  }
}

export const getInternById = async (req, res) => {
  try {
    const user = await prisma.user.findUnique({
      where: { id: req.params.id },
      include: {
        enrollments: { include: { course: true } },
      },
    })
    if (!user) return res.status(404).json({ message: 'Intern not found' })
    if (user.role !== 'intern') return res.status(400).json({ message: 'User is not an intern' })

    const activeEnrollment = user.enrollments.find(e => e.status === 'active' || e.status === 'approved')
    const course = activeEnrollment?.course || null
    const mentorId = activeEnrollment?.mentorId || null
    const mentor = mentorId
      ? await prisma.user.findUnique({ where: { id: mentorId }, select: { id: true, name: true, email: true } })
      : null

    const progress = (course && activeEnrollment)
      ? await prisma.progress.findUnique({ where: { userId_courseId: { userId: user.id, courseId: activeEnrollment.courseId } } })
      : null

    const allCerts = await prisma.certificate.findMany({
      where: { userId: user.id },
      orderBy: { createdAt: 'desc' },
    })
    const certificate = allCerts[0] || null
    const totalModules = course?.modules?.length || 0
    const completedModules = progress?.completedModules?.length || 0
    const progressPct = totalModules > 0 ? Math.round((completedModules / totalModules) * 100) : 0

    res.json({
      id: user.id,
      name: user.name,
      email: user.email,
      phone: user.phone || '',
      university: user.university || '',
      profilePhoto: user.profilePhoto || '',
      role: user.role,
      createdAt: user.createdAt,
      updatedAt: user.updatedAt,
      course,
      mentor,
      enrollments: user.enrollments,
      progress: {
        completedModules,
        totalModules,
        percentage: progressPct,
        completedModuleNumbers: progress?.completedModules || [],
        quizScores: progress?.quizScores || [],
        projectsSubmitted: progress?.projectsSubmitted || 0,
      },
      certificate: certificate ? {
        id: certificate.id,
        eligibilityStatus: certificate.eligibilityStatus,
        certificateStatus: certificate.certificateStatus,
        certId: certificate.certId,
        issuedAt: certificate.issuedAt,
        downloadedAt: certificate.downloadedAt,
        templateId: certificate.templateId || '',
      } : null,
    })
  } catch (error) {
    res.status(500).json({ message: error.message })
  }
}

export const updateIntern = async (req, res) => {
  try {
    const { name, email, phone, university } = req.body
    const user = await prisma.user.findUnique({ where: { id: req.params.id } })
    if (!user) return res.status(404).json({ message: 'Intern not found' })

    const data = {}
    if (name !== undefined) data.name = name
    if (email !== undefined) data.email = email
    if (phone !== undefined) data.phone = phone
    if (university !== undefined) data.university = university

    const updated = await prisma.user.update({ where: { id: req.params.id }, data })
    res.json(updated)
  } catch (error) {
    res.status(500).json({ message: error.message })
  }
}

export const assignBatch = async (req, res) => {
  try {
    const { courseId, batchId } = req.body
    if (!courseId) return res.status(400).json({ message: 'courseId is required' })

    const course = await prisma.course.findUnique({ where: { id: courseId } })
    if (!course) return res.status(404).json({ message: 'Course not found' })

    const existing = await prisma.enrollment.findUnique({
      where: { userId_courseId: { userId: req.params.id, courseId } },
    })

    let enrollment
    if (existing) {
      enrollment = await prisma.enrollment.update({
        where: { id: existing.id },
        data: { status: 'active', batchId: batchId || existing.batchId, approvedAt: new Date(), suspendedAt: null, removedAt: null },
        include: { course: true },
      })
    } else {
      enrollment = await prisma.enrollment.create({
        data: { userId: req.params.id, courseId, batchId: batchId || null, status: 'active', approvedAt: new Date() },
        include: { course: true },
      })
    }

    const io = req.app.locals.io
    if (io) {
      io.to(`user:${req.params.id}`).emit('enrollment-sync', {
        type: 'enrolled',
        enrollment: { id: enrollment.id, courseId: enrollment.courseId, courseTitle: course.title, status: 'active' },
        message: `You have been enrolled in ${course.title}.`,
      })
    }

    res.json(enrollment)
  } catch (error) {
    res.status(500).json({ message: error.message })
  }
}

export const assignMentor = async (req, res) => {
  try {
    const { mentorId, courseId } = req.body
    if (!mentorId) return res.status(400).json({ message: 'mentorId is required' })

    const mentor = await prisma.user.findUnique({ where: { id: mentorId } })
    if (!mentor || mentor.role !== 'mentor') return res.status(404).json({ message: 'Mentor not found' })

    const where = courseId
      ? { userId_courseId: { userId: req.params.id, courseId } }
      : { userId: req.params.id, status: 'active' }

    const enrollment = courseId
      ? await prisma.enrollment.findUnique({ where })
      : await prisma.enrollment.findFirst({ where })

    if (!enrollment) return res.status(404).json({ message: 'Enrollment not found' })

    const updated = await prisma.enrollment.update({
      where: { id: enrollment.id },
      data: { mentorId },
      include: { course: true },
    })
    updated.mentor = mentor ? { id: mentor.id, name: mentor.name, email: mentor.email } : null

    const io = req.app.locals.io
    if (io) {
      io.to(`user:${req.params.id}`).emit('enrollment-sync', {
        type: 'mentor-assigned',
        mentorName: mentor.name,
        message: `Mentor ${mentor.name} has been assigned to you.`,
      })
    }

    res.json(updated)
  } catch (error) {
    res.status(500).json({ message: error.message })
  }
}

export const assignMentorByApplicantId = async (req, res) => {
  try {
    const { applicantId, mentorStaffId, mentorEmail } = req.body
    if (!applicantId) return res.status(400).json({ message: 'applicantId is required' })

    const user = await prisma.user.findUnique({ where: { applicantId } })
    if (!user) return res.status(404).json({ message: 'User not found by applicantId' })

    let mentor = null
    if (mentorStaffId) {
      mentor = await prisma.user.findFirst({ where: { staffId: mentorStaffId, role: 'mentor' } })
    }
    if (!mentor && mentorEmail) {
      mentor = await prisma.user.findUnique({ where: { email: mentorEmail } })
    }

    let enrollment = await prisma.enrollment.findFirst({
      where: { userId: user.id, status: { in: ['active', 'approved', 'applied'] } },
      orderBy: { createdAt: 'desc' },
    })

    // If no enrollment exists, try to find/create one
    if (!enrollment) {
      let course = await prisma.course.findFirst({ orderBy: { createdAt: 'asc' } })
      if (course) {
        enrollment = await prisma.enrollment.create({
          data: {
            userId: user.id,
            courseId: course.id,
            status: 'applied',
            mentorId: mentor?.id || null,
            internId: user.applicantId,
          },
          include: { course: true },
        })
      } else {
        return res.status(404).json({ message: 'No active enrollment or course found' })
      }
    } else {
      const updateData = {}
      if (mentor) updateData.mentorId = mentor.id

      enrollment = await prisma.enrollment.update({
        where: { id: enrollment.id },
        data: updateData,
        include: { course: true },
      })
    }

    // Also update Course.mentorId so the mentor dashboard can find its courses
    if (mentor && enrollment.course) {
      await prisma.course.update({
        where: { id: enrollment.course.id },
        data: { mentorId: mentor.id },
      })
    }

    res.json({ success: true, enrollment, mentor: mentor ? { id: mentor.id, name: mentor.name, email: mentor.email } : null })
  } catch (error) {
    res.status(500).json({ message: error.message })
  }
}

export const suspendIntern = async (req, res) => {
  try {
    const enrollment = await prisma.enrollment.findFirst({
      where: { userId: req.params.id, status: { in: ['active', 'approved'] } },
    })
    if (!enrollment) return res.status(404).json({ message: 'No active enrollment found' })

    const updated = await prisma.enrollment.update({
      where: { id: enrollment.id },
      data: { status: 'suspended', suspendedAt: new Date() },
    })

    const io = req.app.locals.io
    if (io) {
      io.to(`user:${req.params.id}`).emit('enrollment-sync', {
        type: 'suspended',
        message: 'Your access has been suspended.',
      })
    }

    res.json(updated)
  } catch (error) {
    res.status(500).json({ message: error.message })
  }
}

export const reactivateIntern = async (req, res) => {
  try {
    const enrollment = await prisma.enrollment.findFirst({
      where: { userId: req.params.id, status: 'suspended' },
    })
    if (!enrollment) return res.status(404).json({ message: 'No suspended enrollment found' })

    const updated = await prisma.enrollment.update({
      where: { id: enrollment.id },
      data: { status: 'active', approvedAt: new Date(), suspendedAt: null, removedAt: null },
    })

    const io = req.app.locals.io
    if (io) {
      io.to(`user:${req.params.id}`).emit('enrollment-sync', {
        type: 'reactivated',
        message: 'Your access has been reactivated.',
      })
    }

    res.json(updated)
  } catch (error) {
    res.status(500).json({ message: error.message })
  }
}

export const removeIntern = async (req, res) => {
  try {
    const enrollment = await prisma.enrollment.findFirst({
      where: { userId: req.params.id, status: { not: 'removed' } },
    })
    if (!enrollment) return res.status(404).json({ message: 'No enrollment found' })

    const updated = await prisma.enrollment.update({
      where: { id: enrollment.id },
      data: { status: 'removed', removedAt: new Date() },
    })

    const io = req.app.locals.io
    if (io) {
      io.to(`user:${req.params.id}`).emit('enrollment-sync', {
        type: 'removed',
        message: 'Your enrollment has been removed.',
      })
    }

    res.json(updated)
  } catch (error) {
    res.status(500).json({ message: error.message })
  }
}
