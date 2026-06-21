import { prisma } from './server/config/db.js';

async function main() {
  const mentors = await prisma.user.findMany({ where: { role: 'mentor' } });
  for (const mentor of mentors) {
    const batchMentors = await prisma.batchMentor.findMany({
      where: { mentorId: mentor.id },
      include: { batch: true }
    });
    if (batchMentors.length > 0) {
      console.log("Testing mentor:", mentor.name, mentor.email);
      
      const courseIds = new Set();
      for (const bm of batchMentors) {
        if (bm.batch?.courseId) courseIds.add(bm.batch.courseId);
      }
      console.log("Course IDs available to this mentor:", Array.from(courseIds));
      
      for (const courseId of courseIds) {
        const interns = await prisma.enrollment.findMany({
          where: { courseId, status: { in: ['approved', 'active', 'applied'] } }
        });
        console.log(`Found ${interns.length} interns in course ${courseId}`);
      }
    }
  }
}

main().catch(console.error).finally(() => prisma.$disconnect());
