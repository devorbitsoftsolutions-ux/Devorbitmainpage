const { PrismaClient } = require('@prisma/client')
const prisma = new PrismaClient()
async function main() {
  const enrollments = await prisma.enrollment.findMany({
    take: 5,
    select: { id: true, batchId: true, internId: true, userId: true, status: true, courseId: true }
  })
  console.log('Sample enrollments:')
  enrollments.forEach(e => console.log(JSON.stringify(e)))
  
  const allBatchIds = await prisma.enrollment.findMany({
    distinct: ['batchId'],
    select: { batchId: true }
  })
  console.log('\nAll distinct batchIds:', allBatchIds.map(b => b.batchId))
  
  const active = await prisma.enrollment.findMany({
    where: { status: { in: ['active', 'approved', 'applied'] } },
    select: { batchId: true, userId: true, status: true }
  })
  const counts = {}
  active.forEach(e => { counts[e.batchId] = (counts[e.batchId] || 0) + 1 })
  console.log('Active per batchId:', counts)

  // Check if the users exist for those enrollments
  const userIds = active.map(e => e.userId).filter(Boolean)
  const users = await prisma.user.findMany({ where: { id: { in: userIds } }, select: { id: true, name: true } })
  console.log(`\nUsers found for ${userIds.length} enrollment userIds: ${users.length}`)
  
  // Test fetchBatchEnrollments logic manually
  const batchIds = ['BATCH-1001', 'cmqcjdjzh0003jjzcj56798c6']
  const test = await prisma.enrollment.count({
    where: { batchId: { in: batchIds }, status: { in: ['active', 'approved', 'applied'] } }
  })
  console.log(`\nTest query with batchIds ${JSON.stringify(batchIds)} found: ${test} enrollments`)
}
main().catch(console.error)
