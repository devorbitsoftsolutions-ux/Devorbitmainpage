import { prisma } from '../config/db.js'

/**
 * GET /api/admin/stats
 * Returns system-wide statistics for the admin dashboard.
 */
export const getSystemStats = async (req, res) => {
  try {
    const [
      totalUsers,
      totalInterns,
      totalMentors,
      totalAdmins,
      totalCourses,
      totalBatches,
      totalEnrollments,
      activeEnrollments,
      totalWeeks,
      totalTopics,
      totalProjects,
      totalCertificates,
      issuedCertificates,
      totalMessages,
      unreadMessages,
    ] = await Promise.all([
      prisma.user.count(),
      prisma.user.count({ where: { role: 'intern' } }),
      prisma.user.count({ where: { role: 'mentor' } }),
      prisma.user.count({ where: { role: 'admin' } }),
      prisma.course.count(),
      prisma.batch.count(),
      prisma.enrollment.count(),
      prisma.enrollment.count({ where: { status: { in: ['active', 'approved'] } } }),
      prisma.week.count(),
      prisma.topic.count(),
      prisma.project.count(),
      prisma.certificate.count(),
      prisma.certificate.count({ where: { certificateStatus: 'issued' } }),
      prisma.message.count(),
      prisma.message.count({ where: { read: false } }),
    ])

    // Recent enrollments
    const recentEnrollments = await prisma.enrollment.findMany({
      take: 10,
      orderBy: { createdAt: 'desc' },
      include: {
        user: { select: { id: true, name: true, email: true } },
        course: { select: { id: true, title: true } },
      },
    })

    // Enrollments by status
    const statusCounts = await prisma.enrollment.groupBy({
      by: ['status'],
      _count: true,
    })

    res.json({
      users: { total: totalUsers, interns: totalInterns, mentors: totalMentors, admins: totalAdmins },
      courses: { total: totalCourses },
      batches: { total: totalBatches },
      enrollments: { total: totalEnrollments, active: activeEnrollments, byStatus: statusCounts },
      curriculum: { weeks: totalWeeks, topics: totalTopics },
      projects: { total: totalProjects },
      certificates: { total: totalCertificates, issued: totalCertificates - issuedCertificates },
      messaging: { total: totalMessages, unread: unreadMessages },
      recentEnrollments,
    })
  } catch (error) {
    console.error('getSystemStats error:', error)
    res.status(500).json({ message: error.message })
  }
}

/**
 * GET /api/admin/users
 * Get paginated user list with filtering.
 * Query: ?role=mentor&search=xxx&page=1&limit=20
 */
export const getUsers = async (req, res) => {
  try {
    const { role, search, page = 1, limit = 20 } = req.query
    const where = {}
    if (role) where.role = role
    if (search) {
      where.OR = [
        { name: { contains: search, mode: 'insensitive' } },
        { email: { contains: search, mode: 'insensitive' } },
      ]
    }

    const skip = (parseInt(page) - 1) * parseInt(limit)
    const [users, total] = await Promise.all([
      prisma.user.findMany({
        where,
        select: {
          id: true, name: true, email: true, role: true, status: true,
          profilePhoto: true, staffId: true, applicantId: true, phone: true,
          createdAt: true,
        },
        skip,
        take: parseInt(limit),
        orderBy: { createdAt: 'desc' },
      }),
      prisma.user.count({ where }),
    ])

    res.json({
      users,
      total,
      page: parseInt(page),
      totalPages: Math.ceil(total / parseInt(limit)),
    })
  } catch (error) {
    console.error('getUsers error:', error)
    res.status(500).json({ message: error.message })
  }
}

/**
 * GET /api/admin/courses
 * Get all courses with enrollment counts.
 */
export const getCourses = async (req, res) => {
  try {
    const courses = await prisma.course.findMany({
      include: {
        _count: { select: { enrollments: true, weeks: true } },
        mentor: { select: { id: true, name: true, email: true } },
      },
      orderBy: { createdAt: 'desc' },
    })

    const result = courses.map(c => ({
      id: c.id,
      title: c.title,
      description: c.description,
      mentorId: c.mentorId,
      mentor: c.mentor,
      enrollmentCount: c._count.enrollments,
      weekCount: c._count.weeks,
      startDate: c.startDate,
      endDate: c.endDate,
      cohort: c.cohort,
      createdAt: c.createdAt,
    }))

    res.json(result)
  } catch (error) {
    console.error('getCourses error:', error)
    res.status(500).json({ message: error.message })
  }
}

/**
 * GET /api/admin/batches
 * Get all batches with enrollment and mentor counts.
 */
export const getBatches = async (req, res) => {
  try {
    const batches = await prisma.batch.findMany({
      include: {
        _count: { select: { mentors: true } },
        course: { select: { id: true, title: true } },
      },
      orderBy: { createdAt: 'desc' },
    })

    // Get enrollment counts per batch
    const batchIds = batches.map(b => b.batchId)
    const enrollmentCounts = await prisma.enrollment.groupBy({
      by: ['batchId'],
      where: { batchId: { in: batchIds }, status: { in: ['active', 'approved'] } },
      _count: true,
    })
    const countMap = {}
    enrollmentCounts.forEach(e => { countMap[e.batchId] = e._count })

    const result = batches.map(b => ({
      id: b.id,
      batchId: b.batchId,
      name: b.name,
      description: b.description,
      program: b.program,
      courseId: b.courseId,
      courseTitle: b.course?.title || null,
      maxCapacity: b.maxCapacity,
      enrolledCount: countMap[b.batchId] || 0,
      mentorCount: b._count.mentors,
      startDate: b.startDate,
      endDate: b.endDate,
      status: b.status,
      createdAt: b.createdAt,
    }))

    res.json(result)
  } catch (error) {
    console.error('getBatches error:', error)
    res.status(500).json({ message: error.message })
  }
}

/**
 * GET /api/admin/activity
 * Get recent system activity.
 */
export const getRecentActivity = async (req, res) => {
  try {
    const [recentUsers, recentEnrollments, recentProjects, recentMessages] = await Promise.all([
      prisma.user.findMany({
        take: 5,
        orderBy: { createdAt: 'desc' },
        select: { id: true, name: true, role: true, createdAt: true },
      }),
      prisma.enrollment.findMany({
        take: 5,
        orderBy: { createdAt: 'desc' },
        include: {
          user: { select: { name: true } },
          course: { select: { title: true } },
        },
      }),
      prisma.project.findMany({
        take: 5,
        orderBy: { createdAt: 'desc' },
        select: { id: true, title: true, status: true, createdAt: true },
      }),
      prisma.message.findMany({
        take: 5,
        orderBy: { createdAt: 'desc' },
        select: { id: true, text: true, createdAt: true },
      }),
    ])

    const activity = [
      ...recentUsers.map(u => ({ type: 'user', text: `New ${u.role} registered: ${u.name}`, date: u.createdAt })),
      ...recentEnrollments.map(e => ({ type: 'enrollment', text: `${e.user?.name || 'Intern'} enrolled in ${e.course?.title || 'course'}`, date: e.createdAt })),
      ...recentProjects.map(p => ({ type: 'project', text: `Project submitted: ${p.title}`, date: p.createdAt })),
    ].sort((a, b) => new Date(b.date) - new Date(a.date)).slice(0, 15)

    res.json(activity)
  } catch (error) {
    console.error('getRecentActivity error:', error)
    res.status(500).json({ message: error.message })
  }
}

/**
 * GET /api/admin/audit-logs
 * Get paginated audit logs with optional filtering.
 */
export const getAuditLogs = async (req, res) => {
  try {
    const { action, status, userId, page = 1, limit = 50 } = req.query
    const where = {}
    if (action) where.action = { contains: action, mode: 'insensitive' }
    if (status) where.status = status
    if (userId) where.userId = userId

    const skip = (parseInt(page) - 1) * parseInt(limit)
    const [logs, total] = await Promise.all([
      prisma.auditLog.findMany({
        where,
        include: {
          user: { select: { id: true, name: true, email: true, role: true } },
        },
        skip,
        take: parseInt(limit),
        orderBy: { createdAt: 'desc' },
      }),
      prisma.auditLog.count({ where }),
    ])

    res.json({
      logs,
      total,
      page: parseInt(page),
      totalPages: Math.ceil(total / parseInt(limit)),
    })
  } catch (error) {
    console.error('getAuditLogs error:', error)
    res.status(500).json({ message: error.message })
  }
}
