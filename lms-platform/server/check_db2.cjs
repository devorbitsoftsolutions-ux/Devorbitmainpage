const dotenv = require('dotenv')
dotenv.config({ path: '/home/arun/Desktop/Project pages/DevOrbit project/Implimentation/lms-platform/server/.env' })
const { PrismaClient } = require('@prisma/client')
const prisma = new PrismaClient()
async function main() {
  console.log('=== ALL ENROLLMENTS ===')
  const enrollments = await prisma.enrollment.findMany({
    include: {
      user: { select: { id: true, name: true, email: true, role: true } }
    }
  })
  console.log(enrollments.map(e => ({
    id: e.id,
    batchId: e.batchId,
    courseId: e.courseId,
    mentorId: e.mentorId,
    internId: e.internId,
    status: e.status,
    user: e.user
  })))
  
  console.log('\n=== ALL USERS (role=intern) ===')
  const interns = await prisma.user.findMany({ 
    where: { role: 'intern' },
    select: { id: true, name: true, email: true, role: true, mentorId: true }
  })
  console.log(interns)
  
  console.log('\n=== ALL APPLICATIONS ===')
  const apps = await prisma.application.findMany({
    select: { applicantId: true, fullName: true, email: true, status: true, batchId: true, mentorId: true, userId: true }
  })
  console.log(apps)
}
main().catch(e => console.error(e.message))
