import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

async function reseed() {
  // Remove existing weeks/topics then recreate from course.modules
  await prisma.assignmentSubmission.deleteMany();
  await prisma.quizAttempt.deleteMany();
  await prisma.contentProgress.deleteMany();
  await prisma.topic.deleteMany();
  await prisma.week.deleteMany();

  const courses = await prisma.course.findMany();
  for (const course of courses) {
    const modules = course.modules || [];
    for (let i = 0; i < modules.length; i++) {
      const mod = modules[i];
      const week = await prisma.week.create({
        data: {
          courseId: course.id,
          weekNumber: mod.weekNumber || i + 1,
          title: mod.title || `Week ${i + 1}`,
          order: i + 1,
          status: mod.published ? 'published' : 'draft',
          estimatedHours: 2,
          objectives: '',
        },
      });
      const topics = [];
      if (mod.videoUrl) {
        topics.push({
          weekId: week.id,
          title: `${mod.title} - Video`,
          contentType: 'video',
          order: 1,
          content: { url: mod.videoUrl, platform: 'youtube', title: mod.title, description: '' },
          duration: 15,
        });
      }
      if (mod.theoryContent) {
        topics.push({
          weekId: week.id,
          title: `${mod.title} - Theory`,
          contentType: 'theory',
          order: 2,
          content: { body: mod.theoryContent, resources: [] },
          duration: 20,
        });
      }
      topics.push({
        weekId: week.id,
        title: `${mod.title} - Quiz`,
        contentType: 'quiz',
        order: 3,
        content: {
          questions: [
            { question: `What did you learn in ${mod.title}?`, type: 'short_answer', options: [], correctAnswer: '', explanation: 'Review the material above.' },
          ],
          passingCriteria: 50,
          randomized: false,
          timed: false,
          retakeAllowed: true,
        },
        duration: 10,
      });
      for (const topic of topics) {
        await prisma.topic.create({ data: topic });
      }
    }
    console.log(`Migrated ${modules.length} weeks for "${course.title}"`);
  }

  // Ensure enrollments exist
  const interns = await prisma.user.findMany({ where: { role: 'intern' } });
  const allCourses = await prisma.course.findMany();
  for (const user of interns) {
    for (const course of allCourses) {
      await prisma.enrollment.upsert({
        where: { userId_courseId: { userId: user.id, courseId: course.id } },
        update: {},
        create: { userId: user.id, courseId: course.id, status: 'active' },
      });
    }
  }
  console.log(`${interns.length} interns enrolled in ${allCourses.length} courses.`);

  console.log('Reseed complete!');
}

reseed().catch(console.error).finally(() => prisma.$disconnect());
