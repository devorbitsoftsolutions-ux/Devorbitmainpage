import { prisma } from '../config/db.js'

/**
 * Return the set of batch IDs (both `batch.batchId` string and `batch.id` cuid)
 * that are assigned to a given mentor.  Returns a de-duplicated array.
 */
async function getMentorBatchIds(mentorId) {
  const batchMentors = await prisma.batchMentor.findMany({
    where: { mentorId },
    include: { batch: { select: { id: true, batchId: true } } },
  })
  const ids = new Set()
  for (const bm of batchMentors) {
    if (bm.batch?.id) ids.add(bm.batch.id)
    if (bm.batch?.batchId) ids.add(bm.batch.batchId)
  }
  return [...ids]
}

/**
 * Verify that a mentor (or admin) has batch-level access to a specific course.
 *
 * Returns:
 *   { allowed: true,  batchIds: string[] }
 *   { allowed: false, error: string }
 *
 * Admins always pass (they have global access).
 */
export async function verifyMentorCourseAccess(user, courseId) {
  if (!user) return { allowed: false, error: 'Not authenticated' }
  if (user.role === 'admin') return { allowed: true, batchIds: null }

  const course = await prisma.course.findUnique({ where: { id: courseId } })
  if (!course) return { allowed: false, error: 'Course not found' }

  const batchMentors = await prisma.batchMentor.findMany({
    where: { mentorId: user.id },
    include: { batch: { select: { id: true, batchId: true, courseId: true } } },
  })

  // Collect batch IDs where the batch's course matches the requested course
  const matchingBatchIds = new Set()
  for (const bm of batchMentors) {
    if (bm.batch?.courseId === courseId) {
      if (bm.batch.id) matchingBatchIds.add(bm.batch.id)
      if (bm.batch.batchId) matchingBatchIds.add(bm.batch.batchId)
    }
  }

  if (matchingBatchIds.size > 0) {
    return { allowed: true, batchIds: [...matchingBatchIds] }
  }

  return { allowed: false, error: 'You do not have access to this course' }
}

/**
 * Verify that a mentor (or admin) has batch-level ownership of a specific
 * enrollment.  Used for approve/suspend/certificate actions.
 *
 * Returns:
 *   { allowed: true,  enrollment }
 *   { allowed: false, error: string, enrollment?: object }
 */
export async function verifyMentorEnrollmentAccess(user, enrollmentId) {
  if (!user) return { allowed: false, error: 'Not authenticated', enrollment: null }

  const enrollment = await prisma.enrollment.findUnique({
    where: { id: enrollmentId },
    include: { course: true, user: { select: { id: true, name: true, email: true } } },
  })
  if (!enrollment) return { allowed: false, error: 'Enrollment not found', enrollment: null }
  if (user.role === 'admin') return { allowed: true, enrollment }

  // Check BatchMentor: mentor must be assigned to a batch whose batchId matches
  // the enrollment's batchId, OR whose batch.courseId matches the enrollment.courseId.
  if (enrollment.batchId) {
    const batchMentor = await prisma.batchMentor.findFirst({
      where: {
        mentorId: user.id,
        OR: [
          { batch: { batchId: enrollment.batchId } },
          { batch: { id: enrollment.batchId } },
        ],
      },
    })
    if (batchMentor) return { allowed: true, enrollment }
  }

  // Fallback: check if mentor is assigned to any batch for this course
  const courseBatchMentor = await prisma.batchMentor.findFirst({
    where: { mentorId: user.id, batch: { courseId: enrollment.courseId } },
  })
  if (courseBatchMentor) return { allowed: true, enrollment }

  return { allowed: false, error: 'Not your batch', enrollment }
}

/**
 * Get all user IDs of interns enrolled in a mentor's assigned batches
 * for a given course.  Useful for filtering projects/feedback to only
 * those submitted by interns the mentor actually manages.
 */
export async function getMentorInternUserIds(user, courseId) {
  if (!user) return []
  const { allowed, batchIds } = await verifyMentorCourseAccess(user, courseId)
  if (!allowed) return []

  // Admin: return all interns enrolled in the course
  if (user.role === 'admin' || batchIds === null) {
    const enrollments = await prisma.enrollment.findMany({
      where: { courseId, status: { in: ['active', 'approved', 'applied'] } },
      select: { userId: true },
    })
    return [...new Set(enrollments.map(e => e.userId))]
  }

  const enrollments = await prisma.enrollment.findMany({
    where: {
      courseId,
      batchId: { in: batchIds },
      status: { in: ['active', 'approved', 'applied'] },
    },
    select: { userId: true },
  })
  return [...new Set(enrollments.map(e => e.userId))]
}
