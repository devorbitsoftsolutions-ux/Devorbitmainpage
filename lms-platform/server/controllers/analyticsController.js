import { prisma } from '../config/db.js'

/**
 * GET /api/analytics/mentor/:mentorId
 * Mentor performance analytics.
 */
export const getMentorAnalytics = async (req, res) => {
  try {
    const { mentorId } = req.params

    // Get mentor's courses
    const courseIds = await resolveMentorCourseIds(mentorId)

    const [courses, enrollments, projects, feedbacks, weeks] = await Promise.all([
      prisma.course.findMany({ where: { id: { in: courseIds } }, select: { id: true, title: true } }),
      prisma.enrollment.findMany({ where: { courseId: { in: courseIds }, status: { in: ['active', 'approved'] } } }),
      prisma.project.findMany({ where: { courseId: { in: courseIds } } }),
      prisma.feedback.findMany({ where: { courseId: { in: courseIds } } }),
      prisma.week.findMany({ where: { courseId: { in: courseIds } } }),
    ])

    const totalInterns = enrollments.length
    const pendingProjects = projects.filter(p => p.status === 'pending').length
    const gradedProjects = projects.filter(p => p.status === 'approved' || p.status === 'graded').length
    const avgRating = feedbacks.length > 0
      ? feedbacks.reduce((a, f) => {
          const r = f.ratings
          return a + ((r.content || 0) + (r.mentor || 0) + (r.platform || 0)) / 3
        }, 0) / feedbacks.length
      : 0

    // Enrollment trend (last 6 months)
    const sixMonthsAgo = new Date()
    sixMonthsAgo.setMonth(sixMonthsAgo.getMonth() - 6)
    const recentEnrollments = enrollments.filter(e => new Date(e.createdAt) >= sixMonthsAgo)
    const monthlyEnrollments = {}
    for (let i = 5; i >= 0; i--) {
      const d = new Date()
      d.setMonth(d.getMonth() - i)
      const key = d.toISOString().slice(0, 7)
      monthlyEnrollments[key] = 0
    }
    recentEnrollments.forEach(e => {
      const key = new Date(e.createdAt).toISOString().slice(0, 7)
      if (monthlyEnrollments[key] !== undefined) monthlyEnrollments[key]++
    })

    // Projects by status
    const projectsByStatus = {}
    projects.forEach(p => {
      projectsByStatus[p.status] = (projectsByStatus[p.status] || 0) + 1
    })

    res.json({
      totalCourses: courses.length,
      courses,
      totalInterns,
      pendingProjects,
      gradedProjects,
      totalProjects: projects.length,
      avgRating: Math.round(avgRating * 10) / 10,
      totalFeedbacks: feedbacks.length,
      totalWeeks: weeks.length,
      monthlyEnrollments,
      projectsByStatus,
    })
  } catch (error) {
    console.error('getMentorAnalytics error:', error)
    res.status(500).json({ message: error.message })
  }
}

/**
 * GET /api/analytics/course/:courseId
 * Course analytics with intern progress distribution.
 */
export const getCourseAnalytics = async (req, res) => {
  try {
    const { courseId } = req.params

    const [course, enrollments, projects, weeks, topics, feedbacks] = await Promise.all([
      prisma.course.findUnique({ where: { id: courseId } }),
      prisma.enrollment.findMany({
        where: { courseId, status: { in: ['active', 'approved'] } },
        include: { user: { select: { id: true, name: true } } },
      }),
      prisma.project.findMany({ where: { courseId } }),
      prisma.week.findMany({ where: { courseId }, include: { _count: { select: { topics: true } } } }),
      prisma.topic.findMany({ where: { week: { courseId } } }),
      prisma.feedback.findMany({ where: { courseId } }),
    ])

    if (!course) return res.status(404).json({ message: 'Course not found' })

    // Progress distribution
    const progressList = await prisma.progress.findMany({
      where: { courseId, userId: { in: enrollments.map(e => e.userId) } },
    })

    const progressBuckets = { '0-25': 0, '26-50': 0, '51-75': 0, '76-100': 0 }
    const totalTopics = topics.length || 1
    progressList.forEach(p => {
      const pct = Math.round((p.completedModules.length / totalTopics) * 100)
      if (pct <= 25) progressBuckets['0-25']++
      else if (pct <= 50) progressBuckets['26-50']++
      else if (pct <= 75) progressBuckets['51-75']++
      else progressBuckets['76-100']++
    })

    // Interns with no progress entry
    const internsWithProgress = new Set(progressList.map(p => p.userId))
    const noProgress = enrollments.filter(e => !internsWithProgress.has(e.userId)).length

    // Projects by status
    const projectsByStatus = {}
    projects.forEach(p => {
      projectsByStatus[p.status] = (projectsByStatus[p.status] || 0) + 1
    })

    // Rating distribution
    const ratingDist = { 1: 0, 2: 0, 3: 0, 4: 0, 5: 0 }
    feedbacks.forEach(f => {
      const avg = ((f.ratings.content || 0) + (f.ratings.mentor || 0) + (f.ratings.platform || 0)) / 3
      const star = Math.round(avg)
      if (star >= 1 && star <= 5) ratingDist[star]++
    })

    res.json({
      course: { id: course.id, title: course.title, description: course.description },
      totalInterns: enrollments.length,
      totalWeeks: weeks.length,
      totalTopics,
      totalProjects: projects.length,
      pendingReviews: projects.filter(p => p.status === 'pending').length,
      avgRating: feedbacks.length > 0
        ? Math.round(feedbacks.reduce((a, f) => {
            return a + ((f.ratings.content || 0) + (f.ratings.mentor || 0) + (f.ratings.platform || 0)) / 3
          }, 0) / feedbacks.length * 10) / 10
        : 0,
      progressDistribution: { ...progressBuckets, 'No Data': noProgress },
      projectsByStatus,
      ratingDistribution: ratingDist,
      curriculum: weeks.map(w => ({
        id: w.id,
        title: w.title,
        weekNumber: w.weekNumber,
        status: w.status,
        topicCount: w._count.topics,
      })),
    })
  } catch (error) {
    console.error('getCourseAnalytics error:', error)
    res.status(500).json({ message: error.message })
  }
}

/**
 * GET /api/analytics/batch/:batchId
 * Batch performance analytics.
 */
export const getBatchAnalytics = async (req, res) => {
  try {
    const { batchId } = req.params

    const enrollments = await prisma.enrollment.findMany({
      where: { batchId, status: { in: ['active', 'approved'] } },
      include: {
        user: { select: { id: true, name: true, email: true } },
        course: { select: { id: true, title: true } },
      },
    })

    const internIds = [...new Set(enrollments.map(e => e.userId))]
    const courseIds = [...new Set(enrollments.map(e => e.courseId))]

    const [progressList, projects] = await Promise.all([
      prisma.progress.findMany({ where: { userId: { in: internIds }, courseId: { in: courseIds } } }),
      prisma.project.findMany({ where: { userId: { in: internIds }, courseId: { in: courseIds } } }),
    ])

    // Per-intern progress
    const internProgress = internIds.map(id => {
      const p = progressList.find(x => x.userId === id)
      const internProjects = projects.filter(x => x.userId === id)

      return {
        internId: id,
        name: enrollments.find(e => e.userId === id)?.user?.name || 'Unknown',
        modulesCompleted: p?.completedModules?.length || 0,
        projectsSubmitted: internProjects.length,
        projectsApproved: internProjects.filter(x => x.status === 'approved').length,
      }
    })

    // Aggregate stats
    const avgModules = internProgress.reduce((a, i) => a + i.modulesCompleted, 0) / (internProgress.length || 1)
    const avgProjects = internProgress.reduce((a, i) => a + i.projectsSubmitted, 0) / (internProgress.length || 1)

    res.json({
      batchId,
      totalInterns: internIds.length,
      avgModulesCompleted: Math.round(avgModules * 10) / 10,
      avgProjectsPerIntern: Math.round(avgProjects * 10) / 10,
      internProgress,
    })
  } catch (error) {
    console.error('getBatchAnalytics error:', error)
    res.status(500).json({ message: error.message })
  }
}

/**
 * Helper: resolve course IDs for a mentor (same as mentorController).
 */
async function resolveMentorCourseIds(mentorId) {
  const courseIds = new Set()
  const batchMentors = await prisma.batchMentor.findMany({
    where: { mentorId },
    include: { batch: { select: { courseId: true } } },
  })
  for (const bm of batchMentors) {
    if (bm.batch?.courseId) courseIds.add(bm.batch.courseId)
  }
  const directCourses = await prisma.course.findMany({ where: { mentorId }, select: { id: true } })
  for (const c of directCourses) courseIds.add(c.id)
  const enrollments = await prisma.enrollment.findMany({
    where: { mentorId, status: { in: ['active', 'approved'] } },
    select: { courseId: true },
  })
  for (const e of enrollments) courseIds.add(e.courseId)
  return [...courseIds]
}
