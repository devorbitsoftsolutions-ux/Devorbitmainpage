import { prisma } from '../config/db.js'

function batchIdCandidates(batch) {
  return [...new Set([batch?.batchId, batch?.id].filter(Boolean))]
}

async function getMentorBatchCourseIds(mentorId) {
  const batchMentors = await prisma.batchMentor.findMany({
    where: { mentorId },
    include: { batch: { select: { id: true, batchId: true, courseId: true } } },
  })
  const courseIds = new Set()
  const batchIds = new Set()
  for (const bm of batchMentors) {
    if (bm.batch?.courseId) courseIds.add(bm.batch.courseId)
    for (const candidate of batchIdCandidates(bm.batch)) {
      batchIds.add(candidate)
    }
  }
  if (batchIds.size > 0) {
    const enrollments = await prisma.enrollment.findMany({
      where: { batchId: { in: [...batchIds] }, status: { in: ['active', 'approved', 'applied'] } },
      select: { courseId: true },
    })
    for (const e of enrollments) courseIds.add(e.courseId)
  }
  return { courseIds: [...courseIds], batchIds: [...batchIds] }
}

async function hasMentorAccess(mentorId, courseId) {
  const course = await prisma.course.findUnique({ where: { id: courseId } })
  if (!course) return { allowed: false, error: 'Course not found' }
  const user = await prisma.user.findUnique({ where: { id: mentorId } })
  if (user?.role === 'admin') return { allowed: true, course }
  const batchMentor = await prisma.batchMentor.findFirst({
    where: { mentorId, batch: { courseId } },
  })
  if (batchMentor) return { allowed: true, course }
  return { allowed: false, error: 'Not your batch' }
}

async function hasEnrollmentMentorAccess(mentorId, enrollmentId) {
  const enrollment = await prisma.enrollment.findUnique({
    where: { id: enrollmentId },
    include: { course: true },
  })
  if (!enrollment) return { allowed: false, error: 'Enrollment not found', enrollment: null }
  const user = await prisma.user.findUnique({ where: { id: mentorId } })
  if (user?.role === 'admin') return { allowed: true, enrollment }

  // Check BatchMentor: match both batch.batchId (human-readable) and batch.id (cuid)
  if (enrollment.batchId) {
    const batchMentor = await prisma.batchMentor.findFirst({
      where: {
        mentorId,
        OR: [
          { batch: { batchId: enrollment.batchId } },
          { batch: { id: enrollment.batchId } },
        ],
      },
    })
    if (batchMentor) return { allowed: true, enrollment }
  }

  // Fallback: check if mentor is assigned to any batch for this enrollment's course
  const courseBatchMentor = await prisma.batchMentor.findFirst({
    where: { mentorId, batch: { courseId: enrollment.courseId } },
  })
  if (courseBatchMentor) return { allowed: true, enrollment }

  return { allowed: false, error: 'Not your batch', enrollment }
}

async function getInternEnrollmentFilter(reqUser, course) {
  if (reqUser.role === 'admin') {
    return { courseId: course.id, status: { in: ['approved', 'active', 'applied'] } }
  }
  const batchMentors = await prisma.batchMentor.findMany({
    where: { mentorId: reqUser.id },
    include: { batch: true },
  })
  const batchIds = [...new Set(batchMentors.flatMap(bm => batchIdCandidates(bm.batch)))]
  if (batchIds.length === 0) {
    return { courseId: course.id, status: { in: ['approved', 'active', 'applied'] }, batchId: null }
  }
  return {
    courseId: course.id,
    status: { in: ['approved', 'active', 'applied'] },
    batchId: { in: batchIds },
  }
}

export const getInterns = async (req, res) => {
  try {
    const { courseId } = req.params
    const { allowed, error, course } = await hasMentorAccess(req.user.id, courseId)
    if (!allowed) return res.status(403).json({ message: error })

    const filter = await getInternEnrollmentFilter(req.user, course)

    const enrollments = await prisma.enrollment.findMany({
      where: filter,
      include: {
        user: { select: { id: true, name: true, email: true, profilePhoto: true, createdAt: true } },
      },
      orderBy: { createdAt: 'desc' },
    })

    const userIds = enrollments.map(e => e.userId)
    const certificates = await prisma.certificate.findMany({
      where: { userId: { in: userIds }, courseId },
    })
    const certMap = {}
    certificates.forEach(c => { certMap[c.userId] = c })

    const result = enrollments.map(e => ({
      id: e.id,
      userId: e.userId,
      internId: e.internId || '',
      name: e.user.name,
      email: e.user.email,
      status: e.status,
      enrolledAt: e.createdAt,
      approvedAt: e.approvedAt,
      suspendedAt: e.suspendedAt,
      removedAt: e.removedAt,
      profilePhoto: e.user.profilePhoto,
      certificate: certMap[e.userId]
        ? {
            id: certMap[e.userId].id,
            eligibilityStatus: certMap[e.userId].eligibilityStatus,
            certificateStatus: certMap[e.userId].certificateStatus,
            certId: certMap[e.userId].certId,
            issuedAt: certMap[e.userId].issuedAt,
            downloadedAt: certMap[e.userId].downloadedAt,
          }
        : null,
    }))

    res.json(result)
  } catch (error) {
    res.status(500).json({ message: error.message })
  }
}

export const uploadInterns = async (req, res) => {
  try {
    const { courseId } = req.params
    const { allowed, error, course } = await hasMentorAccess(req.user.id, courseId)
    if (!allowed) return res.status(403).json({ message: error })

    const csvData = req.body.csv || req.body.data || ''
    if (!csvData.trim()) return res.status(400).json({ message: 'No CSV data provided' })

    const lines = csvData.trim().split('\n').filter(l => l.trim())
    const header = lines[0].split(',').map(h => h.trim().toLowerCase())
    const idIdx = header.findIndex(h => h === 'internid' || h === 'intern_id' || h === 'id')
    const nameIdx = header.findIndex(h => h === 'name')
    const emailIdx = header.findIndex(h => h === 'email')

    if (idIdx === -1 || nameIdx === -1 || emailIdx === -1) {
      return res.status(400).json({ message: 'CSV must have InternID, Name, and Email columns' })
    }

    const totalRows = lines.length - 1
    let imported = 0
    const failed = []
    const processedIds = new Set()

    for (let i = 1; i < lines.length; i++) {
      const cols = lines[i].split(',').map(c => c.trim())
      const internId = cols[idIdx] || ''
      const name = cols[nameIdx] || ''
      const email = cols[emailIdx] || ''

      const errors = []
      if (!internId) errors.push('Missing InternID')
      if (!name) errors.push('Missing Name')
      if (!email) errors.push('Missing Email')
      if (processedIds.has(internId)) errors.push('Duplicate InternID')
      if (email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) errors.push('Invalid email format')

      processedIds.add(internId)

      if (errors.length > 0) {
        failed.push({ row: i + 1, internId, name, email, errors })
        continue
      }

      try {
        let user = await prisma.user.findUnique({ where: { email } })

        if (!user) {
          const bcrypt = (await import('bcryptjs')).default
          const hashedPassword = await bcrypt.hash('password123', 12)
          user = await prisma.user.create({
            data: {
              name,
              email,
              password: hashedPassword,
              role: 'intern',
            },
          })
        } else if (user.role !== 'intern') {
          failed.push({ row: i + 1, internId, name, email, errors: ['Email belongs to a non-intern user'] })
          continue
        }

        const existing = await prisma.enrollment.findUnique({
          where: { userId_courseId: { userId: user.id, courseId: course.id } },
        })

        if (existing) {
          await prisma.enrollment.update({
            where: { id: existing.id },
            data: {
              internId,
              status: 'approved',
              approvedAt: new Date(),
              mentorId: req.user.id,
              removedAt: null,
              suspendedAt: null,
            },
          });
        } else {
          const batchMentor = await prisma.batchMentor.findFirst({
            where: { mentorId: req.user.id, batch: { courseId: course.id } },
            include: { batch: { select: { batchId: true } } },
          })
          await prisma.enrollment.create({
            data: {
              userId: user.id,
              courseId: course.id,
              mentorId: req.user.id,
              batchId: batchMentor?.batch?.batchId || null,
              internId,
              status: 'approved',
              approvedAt: new Date(),
            },
          });
        }

        imported++
      } catch (err) {
        failed.push({ row: i + 1, internId, name, email, errors: [err.message] })
      }
    }

    res.json({
      totalRows,
      imported,
      failed,
      failedCount: failed.length,
    })
  } catch (error) {
    res.status(500).json({ message: error.message })
  }
}

export const approveIntern = async (req, res) => {
  try {
    const { enrollmentId } = req.params
    const { allowed, error, enrollment } = await hasEnrollmentMentorAccess(req.user.id, enrollmentId)
    if (!allowed) return res.status(enrollment ? 403 : 404).json({ message: error })

    const updated = await prisma.enrollment.update({
      where: { id: enrollmentId },
      data: { status: 'approved', approvedAt: new Date(), suspendedAt: null, removedAt: null },
    })

    res.json(updated)
  } catch (error) {
    res.status(500).json({ message: error.message })
  }
}

export const suspendIntern = async (req, res) => {
  try {
    const { enrollmentId } = req.params
    const { allowed, error, enrollment } = await hasEnrollmentMentorAccess(req.user.id, enrollmentId)
    if (!allowed) return res.status(enrollment ? 403 : 404).json({ message: error })

    const updated = await prisma.enrollment.update({
      where: { id: enrollmentId },
      data: { status: 'suspended', suspendedAt: new Date() },
    })
    res.json(updated)
  } catch (error) {
    res.status(500).json({ message: error.message })
  }
}

export const reactivateIntern = async (req, res) => {
  try {
    const { enrollmentId } = req.params
    const { allowed, error, enrollment } = await hasEnrollmentMentorAccess(req.user.id, enrollmentId)
    if (!allowed) return res.status(enrollment ? 403 : 404).json({ message: error })

    const updated = await prisma.enrollment.update({
      where: { id: enrollmentId },
      data: { status: 'approved', approvedAt: new Date(), suspendedAt: null, removedAt: null },
    })
    res.json(updated)
  } catch (error) {
    res.status(500).json({ message: error.message })
  }
}

export const removeIntern = async (req, res) => {
  try {
    const { enrollmentId } = req.params
    const { allowed, error, enrollment } = await hasEnrollmentMentorAccess(req.user.id, enrollmentId)
    if (!allowed) return res.status(enrollment ? 403 : 404).json({ message: error })

    const [internUser, mentorUser] = await Promise.all([
      prisma.user.findUnique({ where: { id: enrollment.userId } }),
      prisma.user.findUnique({ where: { id: req.user.id } }),
    ])

    let batchName = null
    if (enrollment.batchId) {
      const batch = await prisma.batch.findFirst({
        where: { OR: [{ id: enrollment.batchId }, { batchId: enrollment.batchId }] },
      })
      batchName = batch?.name || null
    }

    const existing = await prisma.deletionRequest.findFirst({
      where: { applicantId: internUser?.applicantId || '', status: 'pending' },
    })
    if (existing) {
      return res.status(409).json({ message: 'A deletion request is already pending for this intern' })
    }

    const request = await prisma.deletionRequest.create({
      data: {
        applicantId: internUser?.applicantId || enrollment.internId || '',
        internName: internUser?.name || 'Unknown',
        mentorId: req.user.id,
        mentorName: mentorUser?.name || 'Unknown',
        batchId: enrollment.batchId || null,
        batchName,
        type: 'intern_removal',
        status: 'pending',
      },
    })

    const io = req.app.locals.io
    if (io) {
      io.emit('admin-notification', {
        type: 'deletion-request',
        message: `New deletion request from ${mentorUser?.name || 'a mentor'}`,
        request: {
          id: request.id,
          internName: request.internName,
          mentorName: request.mentorName,
          batchName: request.batchName,
          createdAt: request.createdAt,
          requestType: 'intern_removal',
        },
      })
    }

    res.status(201).json(request)
  } catch (error) {
    res.status(500).json({ message: error.message })
  }
}

export const searchInterns = async (req, res) => {
  try {
    const { courseId } = req.params
    const { q } = req.query
    const { allowed, error, course } = await hasMentorAccess(req.user.id, courseId)
    if (!allowed) return res.status(403).json({ message: error })

    if (!q || !q.trim()) {
      return getInterns(req, res)
    }

    const filter = await getInternEnrollmentFilter(req.user, course)

    const enrollments = await prisma.enrollment.findMany({
      where: {
        ...filter,
        internId: { contains: q.trim(), mode: 'insensitive' },
      },
      include: {
        user: { select: { id: true, name: true, email: true, profilePhoto: true, createdAt: true } },
      },
      orderBy: { createdAt: 'desc' },
    })

    const userIds = enrollments.map(e => e.userId)
    const certificates = await prisma.certificate.findMany({
      where: { userId: { in: userIds }, courseId },
    })
    const certMap = {}
    certificates.forEach(c => { certMap[c.userId] = c })

    const result = enrollments.map(e => ({
      id: e.id,
      userId: e.userId,
      internId: e.internId || '',
      name: e.user.name,
      email: e.user.email,
      status: e.status,
      enrolledAt: e.createdAt,
      approvedAt: e.approvedAt,
      suspendedAt: e.suspendedAt,
      removedAt: e.removedAt,
      profilePhoto: e.user.profilePhoto,
      certificate: certMap[e.userId]
        ? {
            id: certMap[e.userId].id,
            eligibilityStatus: certMap[e.userId].eligibilityStatus,
            certificateStatus: certMap[e.userId].certificateStatus,
            certId: certMap[e.userId].certId,
            issuedAt: certMap[e.userId].issuedAt,
            downloadedAt: certMap[e.userId].downloadedAt,
          }
        : null,
    }))

    res.json(result)
  } catch (error) {
    res.status(500).json({ message: error.message })
  }
}
