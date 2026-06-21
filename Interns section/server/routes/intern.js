import express from 'express';
import { prisma } from '../config/db.js';
import { authenticate, authorize } from '../middleware/auth.js';
import upload from '../utils/upload.js';
import config from '../config/index.js';

const router = express.Router();

const ACTIVE_ENROLLMENT_STATUSES = ['active', 'approved', 'applied'];

async function getEnrolledCourseIds(userId) {
  const enrollments = await prisma.enrollment.findMany({
    where: { userId, status: { in: ACTIVE_ENROLLMENT_STATUSES } },
    include: { course: true },
  });
  return enrollments;
}

router.get('/stats', authenticate, authorize('intern'), async (req, res) => {
  try {
    const enrollments = await getEnrolledCourseIds(req.user.id);
    if (enrollments.length === 0) {
      return res.json({ courses: [], stats: { completedModules: 0, totalModules: 0, quizzesDone: 0, totalQuizzes: 0, projectsSubmitted: 0, certificates: 0 } });
    }

    const courseId = req.query.courseId || enrollments[0].courseId;
    const enrollment = enrollments.find(e => e.courseId === courseId) || enrollments[0];
    const course = enrollment.course;

    const progress = await prisma.progress.findUnique({
      where: { userId_courseId: { userId: req.user.id, courseId: course.id } },
    });
    const projects = await prisma.project.count({ where: { userId: req.user.id, courseId: course.id } });
    const cert = await prisma.certificate.findUnique({
      where: { userId_courseId: { userId: req.user.id, courseId: course.id } },
    });
    const mentorId = enrollment.mentorId || course.mentorId;
    const mentor = mentorId ? await prisma.user.findUnique({ where: { id: mentorId } }) : null;

    const mentorProfiles = {
      'Dr. Sarah Chen': { qualification: 'Ph.D. in Computer Science', profession: 'Senior Software Engineer | Mentor', bio: '10+ years of experience in full-stack development and teaching. Passionate about helping new developers grow.', whatsapp: '#' },
      'Sarah Senior': { qualification: 'M.Sc. in Software Engineering', profession: 'Lead Developer | Technical Mentor', bio: 'Specializing in React, Node.js, and cloud architecture. I believe in learning by building.', whatsapp: '#' },
    };
    const mentorProfile = mentor ? (mentorProfiles[mentor.name] || { qualification: 'Senior Software Engineer', profession: 'Full Stack Developer | Mentor at DevOrbit', bio: 'Your mentor is here to guide you through the program. Reach out for help with modules, projects, or career advice.', whatsapp: '#' }) : {};

    const publishedWeeks = await prisma.week.findMany({ where: { courseId: course.id, status: { not: 'draft' } }, orderBy: { weekNumber: 'asc' } });
    const weekIds = publishedWeeks.map(w => w.id);
    const curriculumTopics = await prisma.topic.count({
      where: { weekId: { in: weekIds } },
    });
    const topicsCompleted = await prisma.contentProgress.count({
      where: {
        userId: req.user.id,
        completed: true,
        topic: { weekId: { in: weekIds } },
      },
    });
    const quizTopics = await prisma.topic.findMany({
      where: { weekId: { in: weekIds }, contentType: 'quiz' },
    });
    res.json({
      courses: enrollments.map(e => e.course),
      activeCourseId: course.id,
      course,
      enrollment: { batchId: enrollment.batchId, status: enrollment.status },
      mentor: mentor ? { id: mentor.id, name: mentor.name, email: mentor.email, ...mentorProfile } : null,
      curriculumWeeks: publishedWeeks.length,
      curriculumTopics,
      topicsCompleted,
      quizzesDone: progress?.quizScores?.length || 0,
      totalQuizzes: quizTopics.length,
      projectsSubmitted: projects,
      certificates: cert?.isPaid ? 1 : 0,
    });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

router.get('/messages', authenticate, authorize('intern'), async (req, res) => {
  try {
    const messages = await prisma.notification.findMany({
      where: { userId: req.user.id, type: 'message' },
      orderBy: { createdAt: 'desc' },
      take: 20,
    });
    res.json(messages);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

router.post('/quiz-attempt', authenticate, authorize('intern'), async (req, res) => {
  try {
    const { weekNumber, courseId } = req.body;
    const cid = courseId || (await getEnrolledCourseIds(req.user.id))[0]?.courseId;
    if (!cid) return res.status(400).json({ message: 'No course enrolled' });
    const progress = await prisma.progress.upsert({
      where: { userId_courseId: { userId: req.user.id, courseId: cid } },
      create: { userId: req.user.id, courseId: cid, quizScores: [weekNumber] },
      update: { quizScores: { push: weekNumber } },
    });
    res.json(progress);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

router.post('/projects', authenticate, authorize('intern'), upload.single('file'), async (req, res) => {
  try {
    const { title, description, githubLink, weekNumber, courseId } = req.body;
    const cid = courseId || (await getEnrolledCourseIds(req.user.id))[0]?.courseId;
    if (!cid) return res.status(400).json({ message: 'No course enrolled' });
    const project = await prisma.project.create({
      data: {
        userId: req.user.id,
        courseId: cid,
        title, description, githubLink,
        weekNumber: parseInt(weekNumber) || undefined,
        fileUrl: req.file ? `/uploads/${req.file.filename}` : undefined,
      },
    });
    const progress = await prisma.progress.findUnique({
      where: { userId_courseId: { userId: req.user.id, courseId: cid } },
    });
    if (progress) {
      await prisma.progress.update({
        where: { userId_courseId: { userId: req.user.id, courseId: cid } },
        data: { projectsSubmitted: { increment: 1 } },
      });
    }
    res.status(201).json(project);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

router.get('/certificate', authenticate, authorize('intern'), async (req, res) => {
  try {
    const courseId = req.query.courseId || (await getEnrolledCourseIds(req.user.id))[0]?.courseId;
    if (!courseId) return res.json(null);
    const course = await prisma.course.findUnique({ where: { id: courseId } });
    const cert = await prisma.certificate.findUnique({
      where: { userId_courseId: { userId: req.user.id, courseId } },
    });
    const mentor = course ? await prisma.user.findUnique({ where: { id: course.mentorId } }) : null;
    const activeTemplate = await prisma.certificateTemplate.findFirst({
      where: { isActive: true, isDraft: false },
    });
    const enrollment = await prisma.enrollment.findUnique({
      where: { userId_courseId: { userId: req.user.id, courseId } },
    });

    res.json({
      certificate: cert || null,
      courseName: course?.title,
      mentorName: mentor?.name,
      mentorId: course?.mentorId,
      enrollmentStatus: enrollment?.status || 'none',
      template: activeTemplate
        ? { id: activeTemplate.id, name: activeTemplate.name, config: activeTemplate.config }
        : null,
    });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

router.get('/certificate/download', authenticate, authorize('intern'), async (req, res) => {
  try {
    const courseId = req.query.courseId || (await getEnrolledCourseIds(req.user.id))[0]?.courseId;
    if (!courseId) return res.status(404).json({ message: 'Certificate not available' });
    const cert = await prisma.certificate.findUnique({
      where: { userId_courseId: { userId: req.user.id, courseId } },
    });
    if (!cert || (cert.eligibilityStatus !== 'issued' && cert.eligibilityStatus !== 'eligible')) {
      return res.status(404).json({ message: 'Certificate not available' });
    }
    if (cert.pdfUrl) {
      const fullPath = cert.pdfUrl.startsWith('/') ? `.${cert.pdfUrl}` : cert.pdfUrl;
      await prisma.certificate.update({
        where: { id: cert.id },
        data: { downloadedAt: new Date() },
      });
      return res.download(fullPath, `certificate-${cert.certId}.pdf`);
    }
    const { generateAndDownloadPdf } = await import('../controllers/certificateController.js');
    req.params.courseId = courseId;
    return generateAndDownloadPdf(req, res);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

router.post('/feedback', authenticate, authorize('intern'), async (req, res) => {
  try {
    const { content, mentor, platform, comment, isAnonymous, courseId } = req.body;
    const cid = courseId || (await getEnrolledCourseIds(req.user.id))[0]?.courseId;
    if (!cid) return res.status(400).json({ message: 'No course enrolled' });
    const feedback = await prisma.feedback.create({
      data: {
        userId: isAnonymous ? undefined : req.user.id,
        courseId: cid,
        ratings: { content, mentor, platform },
        comment, isAnonymous,
      },
    });
    res.status(201).json(feedback);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

router.get('/my-projects', authenticate, authorize('intern'), async (req, res) => {
  try {
    const courseId = req.query.courseId || (await getEnrolledCourseIds(req.user.id))[0]?.courseId;
    if (!courseId) return res.json([]);
    const projects = await prisma.project.findMany({
      where: { userId: req.user.id, courseId },
    });
    res.json(projects);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

router.get('/mentor-content', authenticate, authorize('intern'), async (req, res) => {
  try {
    const enrollments = await getEnrolledCourseIds(req.user.id)
    if (enrollments.length === 0) {
      return res.json({ mentor: null, resources: [], liveSessions: [], course: null })
    }

    const courseId = req.query.courseId || enrollments[0].courseId
    const enrollment = enrollments.find(e => e.courseId === courseId) || enrollments[0]

    // Find the batch by the enrollment's batchId string
    let batch = null
    let mentor = null
    if (enrollment.batchId) {
      batch = await prisma.batch.findFirst({
        where: { batchId: enrollment.batchId },
        include: {
          mentors: {
            include: {
              mentor: {
                select: { id: true, name: true, email: true, phone: true, staffId: true, profilePhoto: true },
              },
            },
          },
        },
      })
    }

    // Prefer mentor directly from enrollment, fallback to first BatchMentor
    if (enrollment.mentorId) {
      mentor = await prisma.user.findUnique({
        where: { id: enrollment.mentorId },
        select: { id: true, name: true, email: true, phone: true, staffId: true, profilePhoto: true },
      })
    } else if (batch?.mentors?.length > 0) {
      mentor = batch.mentors[0].mentor
    }

    const batchName = batch?.name || null
    const batchId = batch?.batchId || enrollment.batchId || null

    // Fetch learning resources for this course
    const resources = await prisma.learningResource.findMany({
      where: {
        OR: [
          { courseId: enrollment.courseId },
          { week: { courseId: enrollment.courseId } },
        ],
      },
      orderBy: { createdAt: 'desc' },
    })

    // Fetch live sessions for this course
    const liveSessions = await prisma.liveSession.findMany({
      where: {
        OR: [
          { courseId: enrollment.courseId },
          { week: { courseId: enrollment.courseId } },
        ],
      },
      orderBy: { scheduledAt: 'desc' },
    })

    // Fetch published weeks overview
    const publishedWeeks = await prisma.week.findMany({
      where: { courseId: enrollment.courseId, status: { not: 'draft' } },
      orderBy: { weekNumber: 'asc' },
      select: { id: true, weekNumber: true, title: true, status: true },
    })

    const course = enrollment.course
      ? { id: enrollment.course.id, title: enrollment.course.title, description: enrollment.course.description }
      : null

    res.json({
      mentor: mentor
        ? {
            id: mentor.id,
            name: mentor.name,
            email: mentor.email,
            phone: mentor.phone || '',
            staffId: mentor.staffId || '',
            profilePhoto: mentor.profilePhoto || null,
            batchName,
            batchId,
          }
        : null,
      resources: resources.map(r => ({
        id: r.id,
        type: r.type,
        title: r.title,
        url: r.url,
        description: r.description || '',
        createdAt: r.createdAt,
      })),
      liveSessions: liveSessions.map(s => ({
        id: s.id,
        title: s.title,
        platform: s.platform,
        url: s.url,
        description: s.description || '',
        scheduledAt: s.scheduledAt,
        recordingUrl: s.recordingUrl || null,
      })),
      course,
      weeks: publishedWeeks,
    })
  } catch (error) {
    res.status(500).json({ message: error.message })
  }
})

export default router;
