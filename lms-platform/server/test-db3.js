import { prisma } from './config/db.js';

async function resolveMentorCourseIds(mentorId) {
  const courseIds = new Set();
  const batchMentors = await prisma.batchMentor.findMany({
    where: { mentorId },
    include: { batch: { select: { courseId: true } } },
  });
  for (const bm of batchMentors) {
    if (bm.batch?.courseId) courseIds.add(bm.batch.courseId);
  }
  const directCourses = await prisma.course.findMany({ where: { mentorId }, select: { id: true } });
  for (const c of directCourses) courseIds.add(c.id);
  const enrollments = await prisma.enrollment.findMany({ where: { mentorId, status: { in: ['active', 'approved'] } }, select: { courseId: true } });
  for (const e of enrollments) courseIds.add(e.courseId);
  return [...courseIds];
}

async function run() {
  const mentorId = 'cmqcj3y200000wo69gcprwt44'; // Demo Mentor
  
  const batchMentors = await prisma.batchMentor.findMany({
    where: { mentorId },
    include: { batch: true },
  });
  let assignedBatches = batchMentors.map(bm => ({ id: bm.batch.id, batchId: bm.batch.batchId }));
  console.log("assignedBatches:", assignedBatches);

  const courseIds = await resolveMentorCourseIds(mentorId);
  console.log("courseIds:", courseIds);

  let interns = [];
  if (courseIds.length > 0) {
    const activeEnrollments = await prisma.enrollment.findMany({
      where: {
        courseId: { in: courseIds },
        status: { in: ['active', 'approved', 'applied'] },
      },
      include: {
        user: { select: { id: true, name: true, email: true, profilePhoto: true, createdAt: true } },
      },
      orderBy: { createdAt: 'desc' },
    });
    console.log("activeEnrollments count:", activeEnrollments.length);

    const batchIds = assignedBatches.map(b => b.batchId);
    console.log("batchIds:", batchIds);

    interns = activeEnrollments
      .filter(e => e.batchId && batchIds.includes(e.batchId))
      .map(e => ({
        id: e.user.id,
        name: e.user.name,
        batchId: e.batchId,
      }));
    console.log("interns:", interns);
  }
}
run().then(() => process.exit(0));
