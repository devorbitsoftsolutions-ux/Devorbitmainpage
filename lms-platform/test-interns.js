import { prisma } from './server/config/db.js';

async function main() {
  const internsInBatch = await prisma.enrollment.findMany({
    where: { batchId: 'BATCH-1002' },
    include: { user: true }
  });
  console.log("Interns in BATCH-1002:");
  for (const intern of internsInBatch) {
    console.log(`  - ${intern.user.name} (${intern.internId}), CourseId: ${intern.courseId}`);
  }
}

main().catch(console.error).finally(() => prisma.$disconnect());
