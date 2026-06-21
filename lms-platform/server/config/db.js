import { PrismaClient } from '@prisma/client';
import bcrypt from 'bcryptjs';

const prisma = new PrismaClient();

export async function connectDB() {
  try {
    await prisma.$connect();
    console.log('PostgreSQL connected via Prisma');
    await seedDemoData();
    return prisma;
  } catch (error) {
    console.error('Database connection failed:', error.message);
    process.exit(1);
  }
}

async function seedDemoData() {
  const count = await prisma.user.count();
  if (count > 0) return;

  const hashedPassword = await bcrypt.hash('password123', 12);

  const mentor = await prisma.user.create({
    data: {
      name: 'Dr. Sarah Chen',
      email: 'mentor@lms.com',
      password: hashedPassword,
      role: 'mentor',
      profilePhoto: 'https://i.pravatar.cc/150?u=sarah',
      linkedinUrl: 'https://linkedin.com/in/sarahchen',
    },
  });

  const course = await prisma.course.create({
    data: {
      title: 'Full Stack Web Development Internship',
      description: 'A comprehensive 8-week internship program covering modern web development from frontend to backend.',
      mentorId: mentor.id,
      cohort: 'Summer 2026',
      startDate: new Date('2026-06-01'),
      endDate: new Date('2026-07-31'),
      modules: [
        { weekNumber: 1, title: 'JavaScript Fundamentals', videoUrl: 'https://www.youtube.com/embed/W6NZfCO5SIk', theoryContent: '# JavaScript Fundamentals\n\nJavaScript is a versatile programming language...\n\n## Key Concepts\n- Variables & Data Types\n- Functions & Scope\n- Arrays & Objects\n- DOM Manipulation\n- Event Handling', quizLink: 'https://example.com/quiz/week1', labLink: 'https://codesandbox.io/', published: true },
        { weekNumber: 2, title: 'React Basics', videoUrl: 'https://www.youtube.com/embed/Ke90Tje7VS0', theoryContent: '# React.js Fundamentals\n\nReact is a JavaScript library for building user interfaces...\n\n## Topics\n- Components & Props\n- State & Lifecycle\n- Hooks (useState, useEffect)\n- Event Handling\n- Conditional Rendering', quizLink: 'https://example.com/quiz/week2', labLink: 'https://codesandbox.io/', published: true },
        { weekNumber: 3, title: 'Node.js & Express', videoUrl: 'https://www.youtube.com/embed/Oe421EPjeBE', theoryContent: '# Node.js & Express\n\nNode.js allows you to run JavaScript on the server...\n\n## Topics\n- RESTful APIs\n- Express.js Framework\n- Middleware\n- Database Integration', quizLink: 'https://example.com/quiz/week3', labLink: 'https://replit.com/', published: true },
        { weekNumber: 4, title: 'MongoDB & Databases', videoUrl: 'https://www.youtube.com/embed/ofme2o29ngU', theoryContent: '# MongoDB & Database Design\n\nMongoDB is a NoSQL database...\n\n## Topics\n- Document Model\n- CRUD Operations\n- Aggregation Pipeline\n- Schema Design\n- Indexing', quizLink: 'https://example.com/quiz/week4', labLink: 'https://replit.com/', published: false },
        { weekNumber: 5, title: 'Authentication & Security', videoUrl: '', theoryContent: '# Authentication & Security\n\nSecuring your web application is critical...\n\n## Topics\n- JWT Authentication\n- Password Hashing\n- Role-based Access Control\n- Input Validation', quizLink: '', labLink: '', published: false },
      ],
    },
  });

  const course2 = await prisma.course.create({
    data: {
      title: 'Python for Data Science Internship',
      description: 'A 6-week program covering Python, pandas, NumPy, and machine learning fundamentals.',
      mentorId: mentor.id,
      cohort: 'Summer 2026',
      startDate: new Date('2026-06-15'),
      endDate: new Date('2026-07-26'),
      modules: [
        { weekNumber: 1, title: 'Python Basics', videoUrl: 'https://www.youtube.com/embed/rfscVS0vtbw', theoryContent: '# Python Basics\n\nPython is a versatile programming language...', quizLink: 'https://example.com/quiz/py1', published: true },
        { weekNumber: 2, title: 'NumPy & Pandas', videoUrl: 'https://www.youtube.com/embed/VT3AkXy7dOU', theoryContent: '# Data Manipulation\n\nNumPy and Pandas are essential...', quizLink: 'https://example.com/quiz/py2', published: true },
      ],
    },
  });

  const internData = [
    { name: 'Alice Johnson', email: 'alice@test.com', linkedinUrl: 'https://linkedin.com/in/alice' },
    { name: 'Bob Smith', email: 'bob@test.com' },
    { name: 'Charlie Brown', email: 'charlie@test.com' },
    { name: 'Diana Prince', email: 'diana@test.com' },
    { name: 'Eve Adams', email: 'eve@test.com' },
  ];

  const interns = [];
  for (const d of internData) {
    const intern = await prisma.user.create({
      data: {
        ...d,
        password: hashedPassword,
        role: 'intern',
        mentorId: mentor.id,
      },
    });

    await prisma.enrollment.create({
      data: { userId: intern.id, courseId: course.id, status: 'active' },
    });

    await prisma.enrollment.create({
      data: { userId: intern.id, courseId: course2.id, status: 'active' },
    });

    interns.push(intern);
  }

  await prisma.discussion.create({
    data: {
      courseId: course.id,
      authorId: interns[0].id,
      title: 'Tips for understanding closures in JavaScript?',
      body: 'I am struggling with the concept of closures. Can someone explain with a simple example?',
      tags: ['javascript', 'week1', 'closures'],
      replies: [
        { authorId: interns[1].id, body: 'Think of a closure as a function that remembers its outer variables even after the outer function has returned. Here is a simple example: function outer(x) { return function(y) { return x + y; } }' },
        { authorId: interns[2].id, body: 'Great explanation! I would also recommend watching the video on week 1 again - it helped me a lot.' },
      ],
    },
  });

  await prisma.discussion.create({
    data: {
      courseId: course.id,
      authorId: interns[3].id,
      isAnonymous: true,
      title: 'Having trouble setting up React environment',
      body: 'I keep getting errors when trying to create a new React app. Has anyone faced this?',
      tags: ['react', 'week2', 'setup'],
      replies: [
        { authorId: interns[0].id, body: 'Try using `npx create-react-app my-app` instead of npm. Make sure Node.js is updated to v18+' },
      ],
    },
  });

  console.log('Demo data seeded: mentor@lms.com, alice@test.com (password: password123)');
}

export { prisma };
export default connectDB;
