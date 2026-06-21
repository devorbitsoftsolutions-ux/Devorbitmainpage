import { prisma } from '../config/db.js';

const ACTIVE_ENROLLMENT_STATUSES = ['active', 'approved'];

function batchIdCandidates(batch) {
  return [...new Set([batch?.batchId, batch?.id].filter(Boolean))];
}

function mapEnrollmentToIntern(e, batch) {
  return {
    id: e.user.id,
    name: e.user.name,
    email: e.user.email,
    profilePhoto: e.user.profilePhoto,
    enrollmentId: e.id,
    courseId: e.courseId || batch?.courseId || null,
    batchId: e.batchId,
    internId: e.internId,
    status: e.status,
    enrolledAt: e.createdAt,
    approvedAt: e.approvedAt,
  };
}

async function fetchBatchEnrollments(batch) {
  const candidates = batchIdCandidates(batch);
  if (candidates.length === 0) return [];

  return prisma.enrollment.findMany({
    where: {
      batchId: { in: candidates },
      status: { in: ACTIVE_ENROLLMENT_STATUSES },
    },
    include: {
      user: { select: { id: true, name: true, email: true, profilePhoto: true } },
      course: { select: { id: true, title: true } },
    },
    orderBy: { createdAt: 'desc' },
  });
}

function dedupeInterns(interns) {
  const seen = new Set();
  return interns.filter((intern) => {
    const key = intern.enrollmentId || intern.id;
    if (seen.has(key)) return false;
    seen.add(key);
    return true;
  });
}

/**
 * Resolve course IDs accessible to this mentor.
 * Sources (batch-authorised only):
 * 1. BatchMentor → Batch → courseId
 * 2. Enrollments in assigned batches (infers courseId from batch members)
 */
async function resolveMentorCourseIds(mentorId) {
  const courseIds = new Set();

  const batchMentors = await prisma.batchMentor.findMany({
    where: { mentorId },
    include: { batch: { select: { id: true, batchId: true, courseId: true } } },
  });

  for (const bm of batchMentors) {
    if (bm.batch?.courseId) courseIds.add(bm.batch.courseId);
  }

  const assignedBatchIds = batchMentors.flatMap(bm => batchIdCandidates(bm.batch));
  if (assignedBatchIds.length > 0) {
    const batchEnrollments = await prisma.enrollment.findMany({
      where: {
        batchId: { in: assignedBatchIds },
        status: { in: ACTIVE_ENROLLMENT_STATUSES },
      },
      select: { courseId: true },
    });
    for (const e of batchEnrollments) courseIds.add(e.courseId);
  }

  return [...courseIds];
}

/**
 * Get mentor profile data.
 */
function getMentorProfile(user) {
  return {
    id: user.id,
    name: user.name,
    email: user.email,
    profilePhoto: user.profilePhoto || null,
    role: user.role,
    phone: user.phone || null,
    createdAt: user.createdAt,
  };
}

/**
 * GET /mentor/dashboard
 * Returns: profile, batches, courses, interns, stats
 */
export const getMentorDashboard = async (req, res) => {
  try {
    const mentorId = req.user.id;
    const profile = getMentorProfile(req.user);

    // ── Batches via BatchMentor ──
    const batchMentors = await prisma.batchMentor.findMany({
      where: { mentorId },
      include: { batch: true },
    });
    let assignedBatches = batchMentors.map(bm => ({
      id: bm.batch.id,
      batchId: bm.batch.batchId,
      name: bm.batch.name,
      description: bm.batch.description,
      program: bm.batch.program,
      courseId: bm.batch.courseId,
      startDate: bm.batch.startDate,
      endDate: bm.batch.endDate,
      status: bm.batch.status,
      capacity: bm.capacity,
      assignedCount: bm.assignedCount,
      interns: [],
      enrolledCount: 0,
    }));

    // ── Courses via all three sources ──
    const courseIds = await resolveMentorCourseIds(mentorId);

    // Attach enrolled interns to each batch
    if (assignedBatches.length > 0) {
      for (const batch of assignedBatches) {
        const enrollments = await fetchBatchEnrollments(batch);
        batch.interns = enrollments.map(e => mapEnrollmentToIntern(e, batch));
        batch.enrolledCount = enrollments.length;
        // Override stale BatchMentor.assignedCount with real enrollment count
        batch.assignedCount = enrollments.length;
      }
    }

    let courses = [];
    if (courseIds.length > 0) {
      const rawCourses = await prisma.course.findMany({
        where: { id: { in: courseIds } },
      });
      const weeks = await prisma.week.findMany({
        where: { courseId: { in: courseIds } },
        include: { _count: { select: { topics: true } } },
      });
      courses = rawCourses.map(c => {
        const courseWeeks = weeks.filter(w => w.courseId === c.id);
        return {
          id: c.id,
          title: c.title,
          description: c.description,
          mentorId: c.mentorId,
          cohort: c.cohort,
          startDate: c.startDate,
          endDate: c.endDate,
          curriculumWeeks: courseWeeks.length,
          curriculumPublished: courseWeeks.filter(w => w.status === 'published').length,
          topicsCount: courseWeeks.reduce((sum, w) => sum + w._count.topics, 0),
        };
      });
    }

    // ── Interns: assigned batch enrollments only (strict batch isolation) ──
    const interns = dedupeInterns(assignedBatches.flatMap(b => b.interns || []));
    const totalInterns = interns.length;

    // Collect user IDs of interns in the mentor's batches for scoped stats
    const mentorInternUserIds = new Set(interns.map(i => i.id));

    let pendingReviews = 0;
    let totalFeedbacks = 0;
    let avgRating = 0;
    let curriculumWeeksCount = 0;
    let publishedWeeksCount = 0;

    if (courseIds.length > 0) {
      // Only count projects from interns enrolled in the mentor's assigned batches
      const projectFilter = mentorInternUserIds.size > 0
        ? { courseId: { in: courseIds }, userId: { in: [...mentorInternUserIds] } }
        : { courseId: { in: courseIds }, userId: { in: ['__none__'] } }; // return zero when no interns
      const projects = await prisma.project.findMany({ where: projectFilter });
      pendingReviews = projects.filter(p => p.status === 'pending').length;

      // Only count feedback from interns enrolled in the mentor's assigned batches
      const feedbackFilter = mentorInternUserIds.size > 0
        ? { courseId: { in: courseIds }, userId: { in: [...mentorInternUserIds] } }
        : { courseId: { in: courseIds }, userId: { in: ['__none__'] } };
      const feedbacks = await prisma.feedback.findMany({ where: feedbackFilter });
      totalFeedbacks = feedbacks.length;
      avgRating = feedbacks.length > 0
        ? feedbacks.reduce((a, f) => {
            const r = f.ratings;
            const avg = (typeof r.content === 'number' ? r.content : 0)
              + (typeof r.mentor === 'number' ? r.mentor : 0)
              + (typeof r.platform === 'number' ? r.platform : 0);
            return a + avg / 3;
          }, 0) / feedbacks.length
        : 0;

      const allWeeks = await prisma.week.findMany({ where: { courseId: { in: courseIds } } });
      curriculumWeeksCount = allWeeks.length;
      publishedWeeksCount = allWeeks.filter(w => w.status === 'published').length;
    }

    res.json({
      profile,
      batches: assignedBatches,
      courses,
      interns,
      totalInterns,
      pendingReviews,
      totalFeedbacks,
      avgRating: Math.round(avgRating * 10) / 10,
      curriculumWeeksCount,
      publishedWeeksCount,
    });
  } catch (error) {
    console.error('getMentorDashboard error:', error);
    res.status(500).json({ message: error.message });
  }
};

/**
 * GET /mentor/batches
 * Returns batches assigned to this mentor with enrolled interns.
 */
export const getMentorBatches = async (req, res) => {
  try {
    const mentorId = req.user.id;

    // 1. BatchMentor is the primary source
    const batchMentors = await prisma.batchMentor.findMany({
      where: { mentorId },
      include: { batch: true },
    });

    const batches = [];
    for (const bm of batchMentors) {
      const enrollments = await fetchBatchEnrollments(bm.batch);

      batches.push({
        id: bm.batch.id,
        batchId: bm.batch.batchId,
        name: bm.batch.name,
        description: bm.batch.description,
        program: bm.batch.program,
        courseId: bm.batch.courseId || enrollments[0]?.courseId || null,
        courseTitle: enrollments[0]?.course?.title || bm.batch.program || 'Unassigned',
        startDate: bm.batch.startDate,
        endDate: bm.batch.endDate,
        status: bm.batch.status,
        capacity: bm.capacity,
        enrolledCount: enrollments.length,
        interns: enrollments.map(e => mapEnrollmentToIntern(e, bm.batch)),
      });
    }


    res.json(batches);
  } catch (error) {
    console.error('getMentorBatches error:', error);
    res.status(500).json({ message: error.message });
  }
};

/**
 * GET /mentor/courses
 * Returns all courses assigned to this mentor with details.
 */
export const getMentorCourses = async (req, res) => {
  try {
    const mentorId = req.user.id;
    const courseIds = await resolveMentorCourseIds(mentorId);

    if (courseIds.length === 0) return res.json([]);

    const courses = await prisma.course.findMany({
      where: { id: { in: courseIds } },
    });

    const weeks = await prisma.week.findMany({
      where: { courseId: { in: courseIds } },
      include: { _count: { select: { topics: true } } },
    });

    const batchMentors = await prisma.batchMentor.findMany({
      where: { mentorId },
      include: { batch: { select: { batchId: true } } },
    });
    const batchIds = [...new Set(batchMentors.map(bm => bm.batch.batchId).filter(Boolean))];

    let batchEnrollments = []
    if (batchIds.length > 0) {
      batchEnrollments = await prisma.enrollment.findMany({
        where: { batchId: { in: batchIds }, status: { in: ['active', 'approved', 'applied'] } },
        select: { id: true, courseId: true },
      });
    }

    const result = courses.map(c => {
      const courseWeeks = weeks.filter(w => w.courseId === c.id);
      const courseBatchEnrollments = batchEnrollments.filter(e => e.courseId === c.id);
      return {
        id: c.id,
        title: c.title,
        description: c.description,
        mentorId: null,
        cohort: c.cohort,
        startDate: c.startDate,
        endDate: c.endDate,
        curriculumWeeks: courseWeeks.length,
        curriculumPublished: courseWeeks.filter(w => w.status === 'published').length,
        topicsCount: courseWeeks.reduce((sum, w) => sum + w._count.topics, 0),
        enrolledInterns: courseBatchEnrollments.length,
      };
    });

    res.json(result);
  } catch (error) {
    console.error('getMentorCourses error:', error);
    res.status(500).json({ message: error.message });
  }
};

/**
 * GET /mentor/interns/:id
 * Returns intern detail for a specific intern assigned to this mentor.
 * Strict batch-level access: the intern must be enrolled in one of the
 * mentor's assigned batches.  Returns 404 otherwise.
 */
export const getInternDetail = async (req, res) => {
  try {
    const mentorId = req.user.id;

    // Resolve the mentor's assigned batch IDs first — deny early if none
    const batchMentors = await prisma.batchMentor.findMany({
      where: { mentorId },
      include: { batch: true },
    });
    const batchIds = batchMentors.flatMap(bm => batchIdCandidates(bm.batch));

    if (batchIds.length === 0) {
      return res.status(404).json({ message: 'No batches assigned — access denied' });
    }

    const intern = await prisma.user.findUnique({
      where: { id: req.params.id },
      select: { id: true, name: true, email: true, profilePhoto: true, phone: true, createdAt: true },
    });
    if (!intern) return res.status(404).json({ message: 'Intern not found' });

    // The enrollment MUST be in one of the mentor's assigned batches.
    // No conditional bypass — always enforce batchId filter.
    const enrollment = await prisma.enrollment.findFirst({
      where: {
        userId: intern.id,
        batchId: { in: batchIds },
        status: { in: ['active', 'approved', 'applied'] },
      },
    });

    if (!enrollment) {
      return res.status(404).json({
        message: 'No active enrollment found for this intern in your assigned batches',
      });
    }

    const progress = await prisma.progress.findUnique({
      where: { userId_courseId: { userId: intern.id, courseId: enrollment.courseId } },
    });
    const projects = await prisma.project.findMany({
      where: { userId: intern.id, courseId: enrollment.courseId },
      orderBy: { createdAt: 'desc' },
    });
    const feedback = await prisma.feedback.findFirst({
      where: { userId: intern.id, courseId: enrollment.courseId },
    });

    res.json({
      intern,
      enrollment: {
        id: enrollment.id,
        courseId: enrollment.courseId,
        batchId: enrollment.batchId,
        internId: enrollment.internId,
        status: enrollment.status,
        enrolledAt: enrollment.createdAt,
        approvedAt: enrollment.approvedAt,
      },
      progress: progress || { completedModules: [], quizScores: [], projectsSubmitted: 0 },
      projects,
      feedback,
    });
  } catch (error) {
    console.error('getInternDetail error:', error);
    res.status(500).json({ message: error.message });
  }
};
