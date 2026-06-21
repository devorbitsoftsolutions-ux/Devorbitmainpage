import { prisma } from '../config/db.js';
import { verifyMentorCourseAccess, getMentorInternUserIds } from '../middleware/batchAccess.js';

export const submitProject = async (req, res) => {
  try {
    const courseId = req.body.courseId;
    if (!courseId) return res.status(400).json({ message: 'courseId is required' });
    const { weekNumber, title, description, githubLink } = req.body;
    const fileUrl = req.file ? req.file.path : '';
    const project = await prisma.project.create({
      data: {
        userId: req.user.id,
        courseId,
        weekNumber: parseInt(weekNumber) || undefined,
        title, description, githubLink, fileUrl,
      },
    });
    const progress = await prisma.progress.findUnique({
      where: { userId_courseId: { userId: req.user.id, courseId } },
    });
    if (progress) {
      await prisma.progress.update({
        where: { userId_courseId: { userId: req.user.id, courseId } },
        data: { projectsSubmitted: { increment: 1 } },
      });
    }
    res.status(201).json(project);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

export const getMyProjects = async (req, res) => {
  try {
    const courseId = req.query.courseId;
    if (!courseId) return res.json([]);
    const projects = await prisma.project.findMany({
      where: { userId: req.user.id, courseId },
      orderBy: { createdAt: 'desc' },
    });
    res.json(projects);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

/**
 * GET /mentor/projects/:courseId
 * Returns projects only from interns enrolled in the mentor's assigned batches.
 * Enforces strict batch-level isolation — a mentor cannot view projects from
 * batches they do not manage, even by manipulating the courseId URL param.
 */
export const getCourseProjects = async (req, res) => {
  try {
    const { courseId } = req.params;
    const { allowed, error } = await verifyMentorCourseAccess(req.user, courseId);
    if (!allowed) return res.status(403).json({ message: error });

    // Only return projects submitted by interns in the mentor's batches
    const internUserIds = await getMentorInternUserIds(req.user, courseId);
    if (internUserIds.length === 0) return res.json([]);

    const projects = await prisma.project.findMany({
      where: {
        courseId,
        userId: { in: internUserIds },
      },
      include: {
        // Include submitter name for mentor convenience
      },
      orderBy: { createdAt: 'desc' },
    });
    res.json(projects);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

/**
 * PUT /mentor/projects/:projectId/review
 * Allows a mentor to review a project only if the project belongs to an intern
 * enrolled in one of the mentor's assigned batches.
 */
export const reviewProject = async (req, res) => {
  try {
    const { status, mentorFeedback } = req.body;
    if (!['pending', 'reviewed', 'approved'].includes(status)) {
      return res.status(400).json({ message: 'Invalid status' });
    }

    // Fetch the project and verify the mentor has access to its course
    const project = await prisma.project.findUnique({
      where: { id: req.params.projectId },
    });
    if (!project) return res.status(404).json({ message: 'Project not found' });

    const { allowed, error } = await verifyMentorCourseAccess(req.user, project.courseId);
    if (!allowed) return res.status(403).json({ message: error });

    // Verify the project submitter is in the mentor's batches
    const internUserIds = await getMentorInternUserIds(req.user, project.courseId);
    if (!internUserIds.includes(project.userId)) {
      return res.status(403).json({ message: 'This intern is not in your assigned batches' });
    }

    const updated = await prisma.project.update({
      where: { id: req.params.projectId },
      data: { status, mentorFeedback },
    });
    res.json(updated);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};
