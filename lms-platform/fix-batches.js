import { prisma } from './server/config/db.js';

const COURSE_MAP = {
  'Web Development': 'Full Stack Web Development Internship',
  'Mobile Development': 'Full Stack Web Development Internship',
  'UI/UX Design': 'Full Stack Web Development Internship',
  'QA Testing': 'Full Stack Web Development Internship',
  'Data Science': 'Python for Data Science Internship',
  'AI/ML': 'Python for Data Science Internship',
  'Digital Marketing': 'Full Stack Web Development Internship',
};

async function ensureCourse(program) {
  const courseTitle = COURSE_MAP[program] || 'Full Stack Web Development Internship';
  let course = await prisma.course.findFirst({ where: { title: courseTitle } });
  if (!course) {
    course = await prisma.course.create({
      data: { title: courseTitle, description: `${program || 'Internship'} Program` },
    });
  }
  return course;
}

async function main() {
  const batches = await prisma.batch.findMany({ where: { courseId: null } });
  console.log(`Found ${batches.length} batches with missing courseId`);
  
  for (const b of batches) {
    let courseIdToSet = null;
    
    // Check if there are enrollments we can get courseId from
    const enrollments = await prisma.enrollment.findFirst({ where: { batchId: b.batchId } });
    if (enrollments && enrollments.courseId) {
      courseIdToSet = enrollments.courseId;
    } else {
      // Create or find course based on program
      const course = await ensureCourse(b.program);
      courseIdToSet = course.id;
    }
    
    console.log(`Updating batch ${b.batchId} with courseId ${courseIdToSet}`);
    await prisma.batch.update({
      where: { id: b.id },
      data: { courseId: courseIdToSet }
    });
  }
  
  // Also check if any batchMentors need to be assigned as course mentor
  // If the course has no mentorId, we can set it to the first batchMentor
  const courses = await prisma.course.findMany({ where: { mentorId: null } });
  for (const c of courses) {
    const batch = await prisma.batch.findFirst({
      where: { courseId: c.id },
      include: { mentors: true }
    });
    if (batch && batch.mentors.length > 0) {
      console.log(`Setting course ${c.id} mentorId to ${batch.mentors[0].mentorId}`);
      await prisma.course.update({
        where: { id: c.id },
        data: { mentorId: batch.mentors[0].mentorId }
      });
    }
  }
  
  console.log("Done fixing data!");
}

main().catch(console.error).finally(() => prisma.$disconnect());
