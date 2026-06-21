import { prisma } from '../config/db.js';
import { verifyMentorCourseAccess, getMentorInternUserIds } from '../middleware/batchAccess.js';

export const submitFeedback = async (req, res) => {
  try {
    const courseId = req.body.courseId;
    if (!courseId) return res.status(400).json({ message: 'courseId is required' });
    const { ratings, comment, isAnonymous } = req.body;
    const existing = await prisma.feedback.findFirst({
      where: { userId: req.user.id, courseId },
    });
    if (existing) {
      const updated = await prisma.feedback.update({
        where: { id: existing.id },
        data: {
          ratings: ratings || existing.ratings,
          comment: comment !== undefined ? comment : existing.comment,
          isAnonymous: isAnonymous !== undefined ? isAnonymous : existing.isAnonymous,
        },
      });
      return res.json(updated);
    }
    const feedback = await prisma.feedback.create({
      data: {
        userId: req.user.id,
        courseId,
        ratings: ratings || { content: 5, mentor: 5, platform: 5 },
        comment: comment || '',
        isAnonymous: isAnonymous || false,
      },
    });
    res.json(feedback);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

export const getMyFeedback = async (req, res) => {
  try {
    const courseId = req.query.courseId;
    if (!courseId) return res.status(400).json({ message: 'courseId query param required' });
    const feedback = await prisma.feedback.findFirst({
      where: { userId: req.user.id, courseId },
    });
    res.json(feedback || {});
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

/**
 * GET /mentor/feedback/:courseId  (also used by intern routes)
 * For mentors/admins: returns feedback only from interns enrolled in the
 * mentor's assigned batches.  Enforces strict batch-level isolation.
 */
export const getCourseFeedback = async (req, res) => {
  try {
    const { courseId } = req.params;

    // Interns can only view their own feedback (handled by getMyFeedback).
    // Mentors/admins must pass batch-level access control.
    if (req.user.role === 'mentor' || req.user.role === 'admin') {
      const { allowed, error } = await verifyMentorCourseAccess(req.user, courseId);
      if (!allowed) return res.status(403).json({ message: error });

      const internUserIds = await getMentorInternUserIds(req.user, courseId);
      if (internUserIds.length === 0) return res.json([]);

      const feedbacks = await prisma.feedback.findMany({
        where: {
          courseId,
          userId: { in: internUserIds },
        },
        orderBy: { createdAt: 'desc' },
      });
      return res.json(feedbacks);
    }

    // Fallback for interns (shouldn't normally reach here via mentor route)
    const feedbacks = await prisma.feedback.findMany({
      where: { courseId, userId: req.user.id },
      orderBy: { createdAt: 'desc' },
    });
    res.json(feedbacks);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};
