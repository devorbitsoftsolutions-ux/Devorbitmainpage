const dotenv = require('dotenv')
dotenv.config({ path: '/home/arun/Desktop/Project pages/DevOrbit project/Implimentation/lms-platform/server/.env' })
const { PrismaClient } = require('@prisma/client')
const prisma = new PrismaClient()
async function main() {
  console.log('=== USERS (role=mentor) ===')
  const mentors = await prisma.user.findMany({ 
    where: { role: 'mentor' },
    select: { id: true, name: true, email: true, role: true }
  })
  console.log(mentors)
  
  console.log('\n=== BATCHES ===')
  const batches = await prisma.batch.findMany({ 
    select: { id: true, batchId: true, name: true, courseId: true, status: true }
  })
  console.log(batches)
  
  console.log('\n=== BATCH_MENTORS ===')
  const batchMentors = await prisma.batchMentor.findMany({
    include: { 
      batch: { select: { batchId: true, name: true } },
      mentor: { select: { name: true, email: true } }
    }
  })
  console.log(batchMentors)
  
  console.log('\n=== ENROLLMENTS ===')
  const enrollments = await prisma.enrollment.findMany({
    where: { status: { in: ['active', 'approved', 'applied'] } },
    include: {
      user: { select: { id: true, name: true, email: true, role: true } },
      batch: { select: { batchId: true, name: true } }
    }
  })
  console.log(enrollments.map(e => ({
    id: e.id,
    batchId: e.batchId,
    internId: e.internId,
    status: e.status,
    user: e.user,
    batch: e.batch
  })))
}
main().catch(e => console.error(e.message))
