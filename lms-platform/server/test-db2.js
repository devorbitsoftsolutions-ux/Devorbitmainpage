import { PrismaClient } from '@prisma/client';
const prisma = new PrismaClient();

async function run() {
  const batches = await prisma.batch.findMany({ include: { course: true } });
  for (const b of batches) {
    console.log(`Batch: ${b.batchId}, CourseId: ${b.courseId}, CourseTitle: ${b.course?.title}`);
  }
}
run().then(() => prisma.$disconnect());
