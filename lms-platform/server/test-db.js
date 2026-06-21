import { PrismaClient } from '@prisma/client';
const prisma = new PrismaClient();

async function run() {
  const mentors = await prisma.user.findMany({ where: { role: 'mentor' } });
  for (const m of mentors) {
    console.log(`Mentor: ${m.name} (${m.id})`);
    const bm = await prisma.batchMentor.findMany({ where: { mentorId: m.id }, include: { batch: true } });
    console.log(`  Batches assigned:`, bm.map(b => b.batch.batchId));
    
    const enrollments = await prisma.enrollment.findMany({ where: { mentorId: m.id } });
    console.log(`  Enrollments directly assigned:`, enrollments.map(e => e.batchId));
    
    // Check total enrollments with those batchIds
    const batchIds = bm.map(b => b.batch.batchId);
    if (batchIds.length > 0) {
      const internsInBatch = await prisma.enrollment.findMany({ where: { batchId: { in: batchIds } } });
      console.log(`  Interns in assigned batches:`, internsInBatch.map(e => ({ user: e.userId, batch: e.batchId })));
    }
  }
}
run().then(() => prisma.$disconnect());
