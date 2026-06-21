import { prisma } from '../config/db.js'

// ── Shared Authorization Helpers ──
// Checks all three ways a mentor can be linked to a course:
//  1. Course.mentorId (direct assignment)
//  2. Enrollment.mentorId (per-enrollment assignment)
//  3. BatchMentor → Batch.courseId (admin batch assignment)
async function isMentorOfCourse(mentorId, courseId) {
  const course = await prisma.course.findUnique({ where: { id: courseId } })
  if (!course) return { ok: false, course: null }

  const user = await prisma.user.findUnique({ where: { id: mentorId } })
  if (user?.role === 'admin') return { ok: true, course }

  if (course.mentorId === mentorId) return { ok: true, course }

  const enrollment = await prisma.enrollment.findFirst({
    where: { mentorId, courseId, status: { in: ['active', 'approved'] } },
  })
  if (enrollment) return { ok: true, course }

  const batchMentor = await prisma.batchMentor.findFirst({
    where: { mentorId, batch: { courseId } },
  })
  if (batchMentor) return { ok: true, course }

  return { ok: false, course }
}

// Convenience helper for objects reached via week (topic, task, env)
async function isMentorOfWeek(mentorId, weekId) {
  const week = await prisma.week.findUnique({ where: { id: weekId }, include: { course: true } })
  if (!week) return { ok: false, week: null, course: null }
  const { ok, course } = await isMentorOfCourse(mentorId, week.courseId)
  return { ok, week, course }
}

// ── Mentor: Week CRUD ──

export const createWeek = async (req, res) => {
  try {
    const { courseId } = req.params
    const { title, description, objectives, estimatedHours, scheduledDate, prerequisites, moduleId } = req.body
    const { ok, course } = await isMentorOfCourse(req.user.id, courseId)
    if (!course) return res.status(404).json({ message: 'Course not found' })
    if (!ok) return res.status(403).json({ message: 'Not your course' })

    const lastWeek = await prisma.week.findFirst({
      where: { courseId },
      orderBy: { weekNumber: 'desc' },
    })
    const weekNumber = (lastWeek?.weekNumber || 0) + 1

    const week = await prisma.week.create({
      data: {
        courseId,
        moduleId: moduleId || null,
        weekNumber,
        title: title || `Week ${weekNumber}`,
        description,
        objectives,
        estimatedHours: estimatedHours ? parseFloat(estimatedHours) : null,
        order: weekNumber,
        scheduledDate: scheduledDate ? new Date(scheduledDate) : null,
        prerequisites: prerequisites || [],
      },
      include: { topics: { orderBy: { order: 'asc' } } },
    })
    res.status(201).json(week)
  } catch (error) {
    res.status(500).json({ message: error.message })
  }
}

export const updateWeek = async (req, res) => {
  try {
    const { weekId } = req.params
    const { title, description, objectives, estimatedHours, status, order, scheduledDate, prerequisites } = req.body
    const { ok, week } = await isMentorOfWeek(req.user.id, weekId)
    if (!week) return res.status(404).json({ message: 'Week not found' })
    if (!ok) return res.status(403).json({ message: 'Not your course' })

    const updated = await prisma.week.update({
      where: { id: weekId },
      data: {
        ...(title !== undefined && { title }),
        ...(description !== undefined && { description }),
        ...(objectives !== undefined && { objectives }),
        ...(estimatedHours !== undefined && { estimatedHours: parseFloat(estimatedHours) }),
        ...(status !== undefined && { status }),
        ...(order !== undefined && { order }),
        ...(scheduledDate !== undefined && { scheduledDate: scheduledDate ? new Date(scheduledDate) : null }),
        ...(prerequisites !== undefined && { prerequisites }),
      },
      include: { topics: { orderBy: { order: 'asc' } } },
    })
    res.json(updated)
  } catch (error) {
    res.status(500).json({ message: error.message })
  }
}

export const deleteWeek = async (req, res) => {
  try {
    const { weekId } = req.params
    const { ok, week } = await isMentorOfWeek(req.user.id, weekId)
    if (!week) return res.status(404).json({ message: 'Week not found' })
    if (!ok) return res.status(403).json({ message: 'Not your course' })

    await prisma.week.delete({ where: { id: weekId } })
    res.json({ message: 'Week deleted' })
  } catch (error) {
    res.status(500).json({ message: error.message })
  }
}

export const reorderWeeks = async (req, res) => {
  try {
    const { courseId } = req.params
    const { weekIds } = req.body
    const { ok, course } = await isMentorOfCourse(req.user.id, courseId)
    if (!course) return res.status(404).json({ message: 'Course not found' })
    if (!ok) return res.status(403).json({ message: 'Not your course' })

    for (let i = 0; i < weekIds.length; i++) {
      await prisma.week.update({
        where: { id: weekIds[i] },
        data: { order: i + 1, weekNumber: i + 1 },
      })
    }
    const weeks = await prisma.week.findMany({
      where: { courseId },
      orderBy: { order: 'asc' },
      include: { topics: { orderBy: { order: 'asc' } } },
    })
    res.json(weeks)
  } catch (error) {
    res.status(500).json({ message: error.message })
  }
}

// ── Mentor: Topic CRUD ──

export const createTopic = async (req, res) => {
  try {
    const { weekId } = req.params
    const { title, contentType, content, duration } = req.body
    const { ok, week } = await isMentorOfWeek(req.user.id, weekId)
    if (!week) return res.status(404).json({ message: 'Week not found' })
    if (!ok) return res.status(403).json({ message: 'Not your course' })

    const lastTopic = await prisma.topic.findFirst({
      where: { weekId },
      orderBy: { order: 'desc' },
    })

    const topic = await prisma.topic.create({
      data: {
        weekId,
        title: title || 'New Topic',
        contentType: contentType || 'theory',
        content: content || {},
        duration: duration ? parseInt(duration) : null,
        order: (lastTopic?.order || 0) + 1,
      },
    })
    res.status(201).json(topic)
  } catch (error) {
    res.status(500).json({ message: error.message })
  }
}

export const updateTopic = async (req, res) => {
  try {
    const { topicId } = req.params
    const { title, contentType, content, duration, order } = req.body
    const topic = await prisma.topic.findUnique({ where: { id: topicId }, include: { week: true } })
    if (!topic) return res.status(404).json({ message: 'Topic not found' })
    const { ok } = await isMentorOfCourse(req.user.id, topic.week.courseId)
    if (!ok) return res.status(403).json({ message: 'Not your course' })

    const updated = await prisma.topic.update({
      where: { id: topicId },
      data: {
        ...(title !== undefined && { title }),
        ...(contentType !== undefined && { contentType }),
        ...(content !== undefined && { content }),
        ...(duration !== undefined && { duration: parseInt(duration) }),
        ...(order !== undefined && { order }),
      },
    })
    res.json(updated)
  } catch (error) {
    res.status(500).json({ message: error.message })
  }
}

export const deleteTopic = async (req, res) => {
  try {
    const { topicId } = req.params
    const topic = await prisma.topic.findUnique({ where: { id: topicId }, include: { week: true } })
    if (!topic) return res.status(404).json({ message: 'Topic not found' })
    const { ok } = await isMentorOfCourse(req.user.id, topic.week.courseId)
    if (!ok) return res.status(403).json({ message: 'Not your course' })

    await prisma.topic.delete({ where: { id: topicId } })
    res.json({ message: 'Topic deleted' })
  } catch (error) {
    res.status(500).json({ message: error.message })
  }
}

export const reorderTopics = async (req, res) => {
  try {
    const { weekId } = req.params
    const { topicIds } = req.body
    const { ok, week } = await isMentorOfWeek(req.user.id, weekId)
    if (!week) return res.status(404).json({ message: 'Week not found' })
    if (!ok) return res.status(403).json({ message: 'Not your course' })

    for (let i = 0; i < topicIds.length; i++) {
      await prisma.topic.update({
        where: { id: topicIds[i] },
        data: { order: i + 1 },
      })
    }
    const topics = await prisma.topic.findMany({
      where: { weekId },
      orderBy: { order: 'asc' },
    })
    res.json(topics)
  } catch (error) {
    res.status(500).json({ message: error.message })
  }
}

// ── Student: Fetch curriculum ──

export const getCurriculum = async (req, res) => {
  try {
    const { courseId } = req.params
    const modules = await prisma.module.findMany({
      where: { courseId, status: { not: 'draft' } },
      orderBy: { order: 'asc' },
      include: {
        weeks: {
          where: { status: { not: 'draft' } },
          orderBy: { order: 'asc' },
          include: {
            topics: {
              orderBy: { order: 'asc' },
              include: {
                progress: { where: { userId: req.user.id } },
                quizAttempts: { where: { userId: req.user.id }, orderBy: { startedAt: 'desc' }, take: 1 },
                submissions: { where: { userId: req.user.id }, orderBy: { submittedAt: 'desc' }, take: 1 },
              },
            },
            resources: true,
            liveSessions: true,
            dailyTasks: {
              include: {
                submissions: { where: { userId: req.user.id } },
              },
            },
            externalEnvs: true,
          },
        },
      },
    })

    if (modules.length > 0) {
      return res.json(modules)
    }

    // Fallback: return weeks without modules (for courses created before modules existed)
    const weeks = await prisma.week.findMany({
      where: { courseId, status: { not: 'draft' }, moduleId: null },
      orderBy: { order: 'asc' },
      include: {
        topics: {
          orderBy: { order: 'asc' },
          include: {
            progress: { where: { userId: req.user.id } },
            quizAttempts: { where: { userId: req.user.id }, orderBy: { startedAt: 'desc' }, take: 1 },
            submissions: { where: { userId: req.user.id }, orderBy: { submittedAt: 'desc' }, take: 1 },
          },
        },
        resources: true,
        liveSessions: true,
        dailyTasks: {
          include: {
            submissions: { where: { userId: req.user.id } },
          },
        },
        externalEnvs: true,
      },
    })
    res.json(weeks)
  } catch (error) {
    res.status(500).json({ message: error.message })
  }
}

export const getWeekDetail = async (req, res) => {
  try {
    const { weekId } = req.params
    const week = await prisma.week.findUnique({
      where: { id: weekId },
      include: {
        course: { select: { id: true, title: true, description: true } },
        topics: {
          orderBy: { order: 'asc' },
          include: {
            progress: { where: { userId: req.user.id } },
            quizAttempts: { where: { userId: req.user.id }, orderBy: { startedAt: 'desc' }, take: 1 },
            submissions: { where: { userId: req.user.id }, orderBy: { submittedAt: 'desc' }, take: 1 },
          },
        },
        resources: true,
        liveSessions: true,
        dailyTasks: {
          include: {
            submissions: { where: { userId: req.user.id } },
          },
        },
        externalEnvs: true,
      },
    })
    if (!week) return res.status(404).json({ message: 'Week not found' })
    if (week.status === 'draft' && req.user.role !== 'mentor') {
      return res.status(403).json({ message: 'Not published yet' })
    }
    res.json(week)
  } catch (error) {
    res.status(500).json({ message: error.message })
  }
}

export const getMentorCurriculum = async (req, res) => {
  try {
    const { courseId } = req.params
    const { moduleId } = req.query
    const { ok, course } = await isMentorOfCourse(req.user.id, courseId)
    if (!course) return res.status(404).json({ message: 'Course not found' })
    if (!ok) return res.status(403).json({ message: 'Not your course' })

    const where = { courseId }
    if (moduleId) where.moduleId = moduleId

    const weeks = await prisma.week.findMany({
      where,
      orderBy: { order: 'asc' },
      include: { topics: { orderBy: { order: 'asc' } }, dailyTasks: true, externalEnvs: true },
    })
    res.json(weeks)
  } catch (error) {
    res.status(500).json({ message: error.message })
  }
}

// ── Student: Progress ──

export const markTopicComplete = async (req, res) => {
  try {
    const { topicId } = req.params
    const topic = await prisma.topic.findUnique({
      where: { id: topicId },
      include: { week: true },
    })
    if (!topic) return res.status(404).json({ message: 'Topic not found' })

    const progress = await prisma.contentProgress.upsert({
      where: { userId_topicId: { userId: req.user.id, topicId } },
      create: {
        userId: req.user.id,
        topicId,
        completed: true,
        completedAt: new Date(),
      },
      update: {
        completed: true,
        completedAt: new Date(),
      },
    })
    res.json(progress)
  } catch (error) {
    res.status(500).json({ message: error.message })
  }
}

export const getTopicProgress = async (req, res) => {
  try {
    const { topicId } = req.params
    const progress = await prisma.contentProgress.findUnique({
      where: { userId_topicId: { userId: req.user.id, topicId } },
    })
    res.json(progress || { completed: false, watchDuration: 0, watchedPercentage: 0, watchedSegments: [], completionThreshold: 80, totalDuration: null, notes: null, bookmarks: [], score: null, attempts: 0 })
  } catch (error) {
    res.status(500).json({ message: error.message })
  }
}

// ── Student: Video Progress Tracking ──

function mergeSegments(segments) {
  if (!segments || segments.length === 0) return []
  const sorted = [...segments].sort((a, b) => a.start - b.start)
  const merged = [sorted[0]]
  for (let i = 1; i < sorted.length; i++) {
    const last = merged[merged.length - 1]
    const cur = sorted[i]
    if (cur.start <= last.end) {
      last.end = Math.max(last.end, cur.end)
    } else {
      merged.push(cur)
    }
  }
  return merged
}

function calcWatchedPercentage(segments, totalDuration) {
  if (!segments || !totalDuration || totalDuration <= 0) return 0
  const merged = mergeSegments(segments)
  const uniqueWatched = merged.reduce((sum, s) => sum + (s.end - s.start), 0)
  return Math.min(100, Math.round((uniqueWatched / totalDuration) * 100))
}

export const trackVideoProgress = async (req, res) => {
  try {
    const { topicId } = req.params
    const { currentTime, totalDuration, watchedSegments } = req.body

    const topic = await prisma.topic.findUnique({
      where: { id: topicId },
      include: { week: true },
    })
    if (!topic) return res.status(404).json({ message: 'Topic not found' })

    const existing = await prisma.contentProgress.findUnique({
      where: { userId_topicId: { userId: req.user.id, topicId } },
    })

    const existingSegments = existing?.watchedSegments || []
    let allSegments = existingSegments

    if (watchedSegments && Array.isArray(watchedSegments)) {
      allSegments = [...existingSegments, ...watchedSegments]
    } else if (currentTime !== undefined && currentTime > 0) {
      const heartbeats = existing?.watchedSegments || []
      allSegments = [...heartbeats, { start: Math.max(0, currentTime - 2), end: currentTime + 2 }]
    }

    const completionThreshold = topic.content.completionThreshold ?? 80
    const vidTotalDuration = totalDuration || existing?.totalDuration || topic.duration * 60 || null
    const watchedPercentage = vidTotalDuration ? calcWatchedPercentage(allSegments, vidTotalDuration) : 0
    const autoCompleted = !existing?.completed && vidTotalDuration && watchedPercentage >= completionThreshold

    const progress = await prisma.contentProgress.upsert({
      where: { userId_topicId: { userId: req.user.id, topicId } },
      create: {
        userId: req.user.id,
        topicId,
        completed: autoCompleted,
        completedAt: autoCompleted ? new Date() : null,
        watchDuration: Math.round(vidTotalDuration * watchedPercentage / 100) || 0,
        totalDuration: vidTotalDuration,
        watchedPercentage,
        completionThreshold,
        watchedSegments: allSegments,
      },
      update: {
        ...(autoCompleted && { completed: true, completedAt: new Date() }),
        watchDuration: Math.round(vidTotalDuration * watchedPercentage / 100) || 0,
        totalDuration: vidTotalDuration,
        watchedPercentage,
        completionThreshold,
        watchedSegments: allSegments,
      },
    })

    res.json({
      ...progress,
      autoCompleted,
      watchedPercentage,
      uniqueSegments: mergeSegments(allSegments).length,
    })
  } catch (error) {
    res.status(500).json({ message: error.message })
  }
}

export const saveNotes = async (req, res) => {
  try {
    const { topicId } = req.params
    const { notes } = req.body
    const progress = await prisma.contentProgress.upsert({
      where: { userId_topicId: { userId: req.user.id, topicId } },
      create: { userId: req.user.id, topicId, notes },
      update: { notes },
    })
    res.json(progress)
  } catch (error) {
    res.status(500).json({ message: error.message })
  }
}

// ── Student: Quiz ──

export const submitQuiz = async (req, res) => {
  try {
    const { topicId } = req.params
    const { answers } = req.body
    const topic = await prisma.topic.findUnique({ where: { id: topicId } })
    if (!topic) return res.status(404).json({ message: 'Topic not found' })

    const questions = topic.content.questions || []
    let score = 0
    const totalScore = questions.length

    const gradedAnswers = answers.map((a, i) => {
      const q = questions[i]
      if (!q) return { ...a, correct: false, points: 0 }
      const isCorrect = Array.isArray(q.correctAnswer)
        ? JSON.stringify(a.answer?.sort()) === JSON.stringify(q.correctAnswer.sort())
        : a.answer === q.correctAnswer
      if (isCorrect) score++
      return { ...a, correct: isCorrect, points: isCorrect ? 1 : 0 }
    })

    const attempt = await prisma.quizAttempt.create({
      data: {
        userId: req.user.id,
        topicId,
        answers: gradedAnswers,
        score,
        totalScore,
        completedAt: new Date(),
      },
    })

    await prisma.contentProgress.upsert({
      where: { userId_topicId: { userId: req.user.id, topicId } },
      create: { userId: req.user.id, topicId, score, attempts: 1, completed: true, completedAt: new Date() },
      update: { score, attempts: { increment: 1 }, completed: true, completedAt: new Date() },
    })

    res.json({ ...attempt, passed: score >= (topic.content.passingCriteria || 0) })
  } catch (error) {
    res.status(500).json({ message: error.message })
  }
}

export const getQuizAttempts = async (req, res) => {
  try {
    const { topicId } = req.params
    const attempts = await prisma.quizAttempt.findMany({
      where: { userId: req.user.id, topicId },
      orderBy: { startedAt: 'desc' },
    })
    res.json(attempts)
  } catch (error) {
    res.status(500).json({ message: error.message })
  }
}

// ── Student: Assignment ──

export const submitAssignment = async (req, res) => {
  try {
    const { topicId } = req.params
    const { text, githubLink, externalLink } = req.body
    const topic = await prisma.topic.findUnique({ where: { id: topicId } })
    if (!topic) return res.status(404).json({ message: 'Topic not found' })

    const submission = await prisma.assignmentSubmission.create({
      data: {
        userId: req.user.id,
        topicId,
        text,
        githubLink,
        externalLink,
        fileUrl: req.file ? `/uploads/${req.file.filename}` : null,
      },
    })
    res.status(201).json(submission)
  } catch (error) {
    res.status(500).json({ message: error.message })
  }
}

// ── Student: Overall progress ──

export const getCourseProgress = async (req, res) => {
  try {
    const { courseId } = req.params
    const weeks = await prisma.week.findMany({
      where: { courseId, status: { not: 'draft' } },
      include: {
        topics: {
          include: {
            progress: { where: { userId: req.user.id } },
          },
        },
      },
      orderBy: { order: 'asc' },
    })

    let totalTopics = 0
    let completedTopics = 0
    const weeklyProgress = weeks.map((w) => {
      const wt = w.topics.length
      const wc = w.topics.filter((t) => t.progress.length > 0 && t.progress[0].completed).length
      totalTopics += wt
      completedTopics += wc
      return { weekId: w.id, weekTitle: w.title, weekNumber: w.weekNumber, total: wt, completed: wc }
    })

    res.json({
      totalTopics,
      completedTopics,
      percentage: totalTopics ? Math.round((completedTopics / totalTopics) * 100) : 0,
      weeklyProgress,
    })
  } catch (error) {
    res.status(500).json({ message: error.message })
  }
}

// ── Student: Resources ──

export const getResources = async (req, res) => {
  try {
    const { courseId } = req.params
    const resources = await prisma.learningResource.findMany({
      where: { OR: [{ courseId }, { week: { courseId } }] },
      orderBy: { createdAt: 'desc' },
    })
    res.json(resources)
  } catch (error) {
    res.status(500).json({ message: error.message })
  }
}

// ── Module CRUD ──

export const createModule = async (req, res) => {
  try {
    const { courseId } = req.params
    const { title, description, objectives, estimatedDuration } = req.body
    const { ok, course } = await isMentorOfCourse(req.user.id, courseId)
    if (!course) return res.status(404).json({ message: 'Course not found' })
    if (!ok) return res.status(403).json({ message: 'Not your course' })

    const lastModule = await prisma.module.findFirst({
      where: { courseId },
      orderBy: { order: 'desc' },
    })

    const mod = await prisma.module.create({
      data: {
        courseId,
        title: title || 'New Module',
        description,
        objectives,
        estimatedDuration: estimatedDuration ? parseInt(estimatedDuration) : null,
        order: (lastModule?.order || 0) + 1,
      },
    })
    res.status(201).json(mod)
  } catch (error) {
    res.status(500).json({ message: error.message })
  }
}

export const updateModule = async (req, res) => {
  try {
    const { moduleId } = req.params
    const { title, description, objectives, estimatedDuration, status } = req.body
    const mod = await prisma.module.findUnique({ where: { id: moduleId } })
    if (!mod) return res.status(404).json({ message: 'Module not found' })
    const { ok } = await isMentorOfCourse(req.user.id, mod.courseId)
    if (!ok) return res.status(403).json({ message: 'Not your course' })

    const updated = await prisma.module.update({
      where: { id: moduleId },
      data: {
        ...(title !== undefined && { title }),
        ...(description !== undefined && { description }),
        ...(objectives !== undefined && { objectives }),
        ...(estimatedDuration !== undefined && { estimatedDuration: parseInt(estimatedDuration) }),
        ...(status !== undefined && { status }),
      },
    })
    res.json(updated)
  } catch (error) {
    res.status(500).json({ message: error.message })
  }
}

export const deleteModule = async (req, res) => {
  try {
    const { moduleId } = req.params
    const mod = await prisma.module.findUnique({ where: { id: moduleId } })
    if (!mod) return res.status(404).json({ message: 'Module not found' })
    const { ok } = await isMentorOfCourse(req.user.id, mod.courseId)
    if (!ok) return res.status(403).json({ message: 'Not your course' })

    await prisma.module.delete({ where: { id: moduleId } })
    res.json({ message: 'Module deleted' })
  } catch (error) {
    res.status(500).json({ message: error.message })
  }
}

export const reorderModules = async (req, res) => {
  try {
    const { courseId } = req.params
    const { moduleIds } = req.body
    const { ok, course } = await isMentorOfCourse(req.user.id, courseId)
    if (!course) return res.status(404).json({ message: 'Course not found' })
    if (!ok) return res.status(403).json({ message: 'Not your course' })

    for (let i = 0; i < moduleIds.length; i++) {
      await prisma.module.update({
        where: { id: moduleIds[i] },
        data: { order: i + 1 },
      })
    }
    const modules = await prisma.module.findMany({
      where: { courseId },
      orderBy: { order: 'asc' },
      include: { weeks: { orderBy: { order: 'asc' } } },
    })
    res.json(modules)
  } catch (error) {
    res.status(500).json({ message: error.message })
  }
}

export const getModules = async (req, res) => {
  try {
    const { courseId } = req.params
    const modules = await prisma.module.findMany({
      where: { courseId },
      orderBy: { order: 'asc' },
      include: {
        weeks: {
          orderBy: { order: 'asc' },
          include: {
            topics: { orderBy: { order: 'asc' } },
            dailyTasks: true,
            externalEnvs: true,
          },
        },
      },
    })
    res.json(modules)
  } catch (error) {
    res.status(500).json({ message: error.message })
  }
}

// ── Daily Task CRUD ──

export const createTask = async (req, res) => {
  try {
    const { weekId } = req.params
    const { title, description, dueDate, attachments } = req.body
    const { ok, week } = await isMentorOfWeek(req.user.id, weekId)
    if (!week) return res.status(404).json({ message: 'Week not found' })
    if (!ok) return res.status(403).json({ message: 'Not your course' })

    const task = await prisma.dailyTask.create({
      data: {
        weekId,
        title: title || 'New Task',
        description,
        dueDate: dueDate ? new Date(dueDate) : null,
        attachments: attachments || [],
      },
    })
    res.status(201).json(task)
  } catch (error) {
    res.status(500).json({ message: error.message })
  }
}

export const updateTask = async (req, res) => {
  try {
    const { taskId } = req.params
    const { title, description, dueDate, attachments } = req.body
    const task = await prisma.dailyTask.findUnique({ where: { id: taskId }, include: { week: true } })
    if (!task) return res.status(404).json({ message: 'Task not found' })
    const { ok } = await isMentorOfCourse(req.user.id, task.week.courseId)
    if (!ok) return res.status(403).json({ message: 'Not your course' })

    const updated = await prisma.dailyTask.update({
      where: { id: taskId },
      data: {
        ...(title !== undefined && { title }),
        ...(description !== undefined && { description }),
        ...(dueDate !== undefined && { dueDate: dueDate ? new Date(dueDate) : null }),
        ...(attachments !== undefined && { attachments }),
      },
    })
    res.json(updated)
  } catch (error) {
    res.status(500).json({ message: error.message })
  }
}

export const deleteTask = async (req, res) => {
  try {
    const { taskId } = req.params
    const task = await prisma.dailyTask.findUnique({ where: { id: taskId }, include: { week: true } })
    if (!task) return res.status(404).json({ message: 'Task not found' })
    const { ok } = await isMentorOfCourse(req.user.id, task.week.courseId)
    if (!ok) return res.status(403).json({ message: 'Not your course' })

    await prisma.dailyTask.delete({ where: { id: taskId } })
    res.json({ message: 'Task deleted' })
  } catch (error) {
    res.status(500).json({ message: error.message })
  }
}

export const submitTask = async (req, res) => {
  try {
    const { taskId } = req.params
    const { text } = req.body
    const task = await prisma.dailyTask.findUnique({ where: { id: taskId } })
    if (!task) return res.status(404).json({ message: 'Task not found' })

    const submission = await prisma.dailyTaskSubmission.upsert({
      where: { taskId_userId: { taskId, userId: req.user.id } },
      create: {
        taskId,
        userId: req.user.id,
        text,
        fileUrl: req.file ? `/uploads/${req.file.filename}` : null,
        status: 'submitted',
        submittedAt: new Date(),
      },
      update: {
        text,
        fileUrl: req.file ? `/uploads/${req.file.filename}` : undefined,
        status: 'submitted',
        submittedAt: new Date(),
      },
    })
    res.json(submission)
  } catch (error) {
    res.status(500).json({ message: error.message })
  }
}

export const reviewTask = async (req, res) => {
  try {
    const { taskId, userId } = req.params
    const { status, feedback } = req.body
    const submission = await prisma.dailyTaskSubmission.findUnique({
      where: { taskId_userId: { taskId, userId } },
    })
    if (!submission) return res.status(404).json({ message: 'Submission not found' })

    const updated = await prisma.dailyTaskSubmission.update({
      where: { taskId_userId: { taskId, userId } },
      data: {
        ...(status !== undefined && { status }),
        ...(feedback !== undefined && { feedback }),
        reviewedAt: new Date(),
      },
    })
    res.json(updated)
  } catch (error) {
    res.status(500).json({ message: error.message })
  }
}

// ── External Environment CRUD ──

export const createExternalEnv = async (req, res) => {
  try {
    const { weekId } = req.params
    const { title, platform, url, description, instructions } = req.body
    const { ok, week } = await isMentorOfWeek(req.user.id, weekId)
    if (!week) return res.status(404).json({ message: 'Week not found' })
    if (!ok) return res.status(403).json({ message: 'Not your course' })

    const env = await prisma.externalEnvironment.create({
      data: { weekId, title, platform, url, description, instructions },
    })
    res.status(201).json(env)
  } catch (error) {
    res.status(500).json({ message: error.message })
  }
}

export const updateExternalEnv = async (req, res) => {
  try {
    const { envId } = req.params
    const { title, platform, url, description, instructions } = req.body
    const env = await prisma.externalEnvironment.findUnique({ where: { id: envId }, include: { week: true } })
    if (!env) return res.status(404).json({ message: 'Environment not found' })
    const { ok } = await isMentorOfCourse(req.user.id, env.week.courseId)
    if (!ok) return res.status(403).json({ message: 'Not your course' })

    const updated = await prisma.externalEnvironment.update({
      where: { id: envId },
      data: {
        ...(title !== undefined && { title }),
        ...(platform !== undefined && { platform }),
        ...(url !== undefined && { url }),
        ...(description !== undefined && { description }),
        ...(instructions !== undefined && { instructions }),
      },
    })
    res.json(updated)
  } catch (error) {
    res.status(500).json({ message: error.message })
  }
}

export const deleteExternalEnv = async (req, res) => {
  try {
    const { envId } = req.params
    const env = await prisma.externalEnvironment.findUnique({ where: { id: envId }, include: { week: true } })
    if (!env) return res.status(404).json({ message: 'Environment not found' })
    const { ok } = await isMentorOfCourse(req.user.id, env.week.courseId)
    if (!ok) return res.status(403).json({ message: 'Not your course' })

    await prisma.externalEnvironment.delete({ where: { id: envId } })
    res.json({ message: 'Environment deleted' })
  } catch (error) {
    res.status(500).json({ message: error.message })
  }
}

// ── Mentor: Submissions & Grading ──

export const getSubmissions = async (req, res) => {
  try {
    const { topicId } = req.params
    const topic = await prisma.topic.findUnique({ where: { id: topicId }, include: { week: true } })
    if (!topic) return res.status(404).json({ message: 'Topic not found' })
    const { ok } = await isMentorOfCourse(req.user.id, topic.week.courseId)
    if (!ok) return res.status(403).json({ message: 'Not your course' })

    const submissions = await prisma.assignmentSubmission.findMany({
      where: { topicId },
      orderBy: { submittedAt: 'desc' },
      include: { user: { select: { id: true, name: true, email: true } } },
    })
    res.json(submissions)
  } catch (error) {
    res.status(500).json({ message: error.message })
  }
}

export const gradeSubmission = async (req, res) => {
  try {
    const { submissionId } = req.params
    const { score, feedback } = req.body

    const submission = await prisma.assignmentSubmission.findUnique({
      where: { id: submissionId },
      include: { topic: { include: { week: true } } },
    })
    if (!submission) return res.status(404).json({ message: 'Submission not found' })
    const { ok } = await isMentorOfCourse(req.user.id, submission.topic.week.courseId)
    if (!ok) return res.status(403).json({ message: 'Not your course' })

    const updated = await prisma.assignmentSubmission.update({
      where: { id: submissionId },
      data: { score: score !== undefined ? parseFloat(score) : undefined, feedback, status: 'graded', gradedAt: new Date() },
    })

    // Notify the student
    await prisma.notification.create({
      data: {
        userId: submission.userId,
        type: 'grade',
        message: `Your assignment "${submission.topic.title}" has been graded. Score: ${score}`,
        senderId: req.user.id,
      },
    })

    const io = req.app.get('io')
    if (io) {
      io.to(`user:${submission.userId}`).emit('notification', { type: 'grade', message: `Your assignment has been graded. Score: ${score}` })
    }

    res.json(updated)
  } catch (error) {
    res.status(500).json({ message: error.message })
  }
}
