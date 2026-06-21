import { prisma } from '../config/db.js';

export const getMyCourse = async (req, res) => {
  try {
    const enrollments = await prisma.enrollment.findMany({
      where: { userId: req.user.id, status: 'active' },
      include: { course: true },
    });

    /* Also include courses where user is mentor */
    const mentorCourses = await prisma.course.findMany({
      where: { mentorId: req.user.id },
    });

    const allCourses = [
      ...enrollments.map(e => e.course),
      ...mentorCourses.filter(mc => !enrollments.some(e => e.courseId === mc.id)),
    ];

    if (allCourses.length === 0) return res.json({ courses: [] });

    const courseId = req.query.courseId || allCourses[0].id;
    const course = allCourses.find(c => c.id === courseId) || allCourses[0];

    const progress = await prisma.progress.findUnique({
      where: { userId_courseId: { userId: req.user.id, courseId: course.id } },
    });

    res.json({
      courses: allCourses,
      activeCourseId: course.id,
      course,
      progress,
    });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

export const getCourseModules = async (req, res) => {
  try {
    const course = await prisma.course.findUnique({ where: { id: req.params.courseId } });
    if (!course) return res.status(404).json({ message: 'Course not found' });
    res.json(course.modules);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

export const getModule = async (req, res) => {
  try {
    const course = await prisma.course.findUnique({ where: { id: req.params.courseId } });
    if (!course) return res.status(404).json({ message: 'Course not found' });
    const mod = course.modules.find(m => m.weekNumber === parseInt(req.params.weekNumber));
    if (!mod) return res.status(404).json({ message: 'Module not found' });
    if (!mod.published && req.user.role !== 'mentor') {
      return res.status(403).json({ message: 'Module not published yet' });
    }
    res.json(mod);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

export const completeModule = async (req, res) => {
  try {
    const weekNumber = parseInt(req.params.weekNumber);
    const courseId = req.params.courseId;
    if (!courseId) return res.status(400).json({ message: 'Course ID required' });
    const progress = await prisma.progress.upsert({
      where: { userId_courseId: { userId: req.user.id, courseId } },
      create: { userId: req.user.id, courseId, completedModules: [weekNumber] },
      update: { completedModules: { push: weekNumber } },
    });
    res.json(progress);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

export const upsertModule = async (req, res) => {
  try {
    const course = await prisma.course.findUnique({ where: { id: req.params.courseId } });
    if (!course) return res.status(404).json({ message: 'Course not found' });
    if (course.mentorId !== req.user.id) {
      const hasEnrollment = await prisma.enrollment.findFirst({
        where: { mentorId: req.user.id, courseId: req.params.courseId, status: 'active' },
      });
      if (!hasEnrollment) return res.status(403).json({ message: 'Not your course' });
    }
    const { weekNumber, title, videoUrl, theoryContent, quizLink, labLink, published } = req.body;
    const modules = [...course.modules];
    const existing = modules.find(m => m.weekNumber === weekNumber);
    const data = { weekNumber, title, videoUrl, theoryContent, quizLink, labLink, published };
    if (existing) {
      Object.assign(existing, data);
    } else {
      modules.push(data);
    }
    await prisma.course.update({ where: { id: req.params.courseId }, data: { modules } });
    res.json(modules);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};
