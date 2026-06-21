import { prisma } from './server/config/db.js';

async function main() {
  const batches = await prisma.batch.findMany({ include: { mentors: true } });
  for (const b of batches) {
    console.log(`Batch: ${b.batchId}, CourseId: ${b.courseId}, Mentors: ${b.mentors.length}`);
    const enrollments = await prisma.enrollment.findMany({ where: { batchId: b.batchId } });
    console.log(`  Enrollments: ${enrollments.length}`);
    if (enrollments.length > 0) {
      console.log(`  Course ID of first enrollment: ${enrollments[0].courseId}`);
    }
  }
}

main().catch(console.error).finally(() => prisma.$disconnect());
