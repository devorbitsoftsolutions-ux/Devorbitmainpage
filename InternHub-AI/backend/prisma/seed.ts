import { PrismaClient, Role, CourseLevel, LessonType, QuestionType, AchievementType } from '@prisma/client';
import * as bcrypt from 'bcryptjs';

const prisma = new PrismaClient();

async function main() {
  console.log('Seeding database...');

  // Clean existing data
  await prisma.userAchievement.deleteMany();
  await prisma.achievement.deleteMany();
  await prisma.notification.deleteMany();
  await prisma.progress.deleteMany();
  await prisma.enrollment.deleteMany();
  await prisma.certificate.deleteMany();
  await prisma.projectReview.deleteMany();
  await prisma.projectSubmission.deleteMany();
  await prisma.project.deleteMany();
  await prisma.submission.deleteMany();
  await prisma.assignment.deleteMany();
  await prisma.testAttempt.deleteMany();
  await prisma.test.deleteMany();
  await prisma.quizAttempt.deleteMany();
  await prisma.question.deleteMany();
  await prisma.quiz.deleteMany();
  await prisma.resource.deleteMany();
  await prisma.lesson.deleteMany();
  await prisma.module.deleteMany();
  await prisma.course.deleteMany();
  await prisma.user.deleteMany();

  const hashedPassword = await bcrypt.hash('admin123', 12);
  const mentorPassword = await bcrypt.hash('mentor123', 12);

  // Create admin user
  const admin = await prisma.user.create({
    data: {
      email: 'admin@internhub.ai',
      password: hashedPassword,
      name: 'Admin User',
      role: Role.SUPER_ADMIN,
      title: 'Platform Administrator',
      bio: 'Platform administrator for InternHub AI',
      isActive: true,
    },
  });
  console.log('Created admin user:', admin.email);

  // Create mentor
  const mentor = await prisma.user.create({
    data: {
      email: 'mentor@internhub.ai',
      password: mentorPassword,
      name: 'John Mentor',
      role: Role.MENTOR,
      title: 'Senior Software Engineering Mentor',
      bio: 'Experienced software engineer with 10+ years in full-stack development',
      isActive: true,
    },
  });
  console.log('Created mentor:', mentor.email);

  // Create sample interns
  const intern1 = await prisma.user.create({
    data: {
      email: 'intern1@internhub.ai',
      password: hashedPassword,
      name: 'Alice Intern',
      role: Role.INTERN,
      title: 'Software Engineering Intern',
      bio: 'Passionate about web development',
      isActive: true,
    },
  });

  const intern2 = await prisma.user.create({
    data: {
      email: 'intern2@internhub.ai',
      password: hashedPassword,
      name: 'Bob Intern',
      role: Role.INTERN,
      title: 'Data Science Intern',
      bio: 'Love working with data and ML models',
      isActive: true,
    },
  });
  console.log('Created sample interns');

  // Create courses
  const course1 = await prisma.course.create({
    data: {
      title: 'Full-Stack Web Development Bootcamp',
      description: 'Comprehensive bootcamp covering modern full-stack development with React, Node.js, TypeScript, and PostgreSQL. Build real-world applications from scratch.',
      category: 'Web Development',
      level: CourseLevel.BEGINNER,
      duration: '12 weeks',
      tags: ['react', 'nodejs', 'typescript', 'postgresql', 'fullstack'],
      requirements: ['Basic programming knowledge', 'Familiarity with JavaScript'],
      mentorId: mentor.id,
      isPublished: true,
      order: 1,
    },
  });

  const course2 = await prisma.course.create({
    data: {
      title: 'Cloud Architecture on AWS',
      description: 'Master cloud architecture patterns, microservices, serverless computing, and DevOps practices on Amazon Web Services.',
      category: 'Cloud Computing',
      level: CourseLevel.INTERMEDIATE,
      duration: '8 weeks',
      tags: ['aws', 'cloud', 'devops', 'serverless', 'microservices'],
      requirements: ['Basic understanding of web applications', 'Command line familiarity'],
      mentorId: mentor.id,
      isPublished: true,
      order: 2,
    },
  });

  const course3 = await prisma.course.create({
    data: {
      title: 'Machine Learning Engineering',
      description: 'Learn to build, deploy, and maintain production ML systems. Covers ML pipelines, model serving, monitoring, and MLOps best practices.',
      category: 'AI & Machine Learning',
      level: CourseLevel.ADVANCED,
      duration: '10 weeks',
      tags: ['machine-learning', 'python', 'mlops', 'deep-learning', 'ai'],
      requirements: ['Python proficiency', 'Basic statistics', 'Linear algebra'],
      mentorId: mentor.id,
      isPublished: true,
      order: 3,
    },
  });
  console.log('Created 3 sample courses');

  // Create modules for Course 1
  const module1_1 = await prisma.module.create({
    data: {
      title: 'JavaScript Fundamentals',
      description: 'Master modern JavaScript including ES6+ features, async programming, and error handling',
      courseId: course1.id,
      order: 1,
      isPublished: true,
    },
  });

  const module1_2 = await prisma.module.create({
    data: {
      title: 'React & TypeScript',
      description: 'Build modern UIs with React 18, TypeScript, and state management',
      courseId: course1.id,
      order: 2,
      isPublished: true,
      prerequisiteId: module1_1.id,
    },
  });

  const module1_3 = await prisma.module.create({
    data: {
      title: 'Node.js Backend Development',
      description: 'Create RESTful APIs with NestJS, Prisma, and PostgreSQL',
      courseId: course1.id,
      order: 3,
      isPublished: true,
      prerequisiteId: module1_2.id,
    },
  });

  const module1_4 = await prisma.module.create({
    data: {
      title: 'Capstone Project',
      description: 'Build a full-stack application from scratch',
      courseId: course1.id,
      order: 4,
      isPublished: false,
      prerequisiteId: module1_3.id,
    },
  });
  console.log('Created modules for Course 1');

  // Create modules for Course 2
  const module2_1 = await prisma.module.create({
    data: {
      title: 'AWS Fundamentals',
      description: 'Core AWS services: EC2, S3, IAM, VPC',
      courseId: course2.id,
      order: 1,
      isPublished: true,
    },
  });

  const module2_2 = await prisma.module.create({
    data: {
      title: 'Serverless Architecture',
      description: 'Lambda, API Gateway, DynamoDB, and event-driven patterns',
      courseId: course2.id,
      order: 2,
      isPublished: true,
    },
  });

  // Create modules for Course 3
  const module3_1 = await prisma.module.create({
    data: {
      title: 'Python for ML',
      description: 'NumPy, Pandas, Scikit-learn fundamentals',
      courseId: course3.id,
      order: 1,
      isPublished: true,
    },
  });

  // Create lessons for Module 1.1
  await prisma.lesson.createMany({
    data: [
      {
        title: 'Introduction to JavaScript',
        description: 'Overview of JavaScript and its ecosystem',
        type: LessonType.VIDEO,
        content: { keyPoints: ['History of JS', 'Execution context', 'Event loop'], summary: 'JavaScript is a single-threaded, non-blocking, asynchronous language.' },
        videoUrl: 'https://www.youtube.com/watch?v=example1',
        videoProvider: 'youtube',
        duration: 1800,
        moduleId: module1_1.id,
        order: 1,
      },
      {
        title: 'ES6+ Features',
        description: 'Modern JavaScript features',
        type: LessonType.READING,
        content: { topics: ['Arrow functions', 'Destructuring', 'Spread operator', 'Template literals', 'Modules'], codeExample: 'const sum = (a, b) => a + b;' },
        duration: 2700,
        moduleId: module1_1.id,
        order: 2,
      },
      {
        title: 'Async Programming',
        description: 'Callbacks, Promises, and Async/Await',
        type: LessonType.CODING,
        content: { exercises: ['Convert callback to promise', 'Implement async/await', 'Error handling with try/catch'], starterCode: '// Write an async function' },
        duration: 3600,
        moduleId: module1_1.id,
        order: 3,
      },
    ],
  });
  console.log('Created lessons for Module 1.1');

  // Create lessons for Module 1.2
  await prisma.lesson.createMany({
    data: [
      {
        title: 'React Fundamentals',
        description: 'Components, Props, and State',
        type: LessonType.VIDEO,
        content: { topics: ['JSX', 'Functional components', 'Hooks', 'Component lifecycle'] },
        videoUrl: 'https://www.youtube.com/watch?v=example2',
        videoProvider: 'youtube',
        duration: 2400,
        moduleId: module1_2.id,
        order: 1,
      },
      {
        title: 'TypeScript with React',
        description: 'Type-safe React components',
        type: LessonType.READING,
        content: { topics: ['TypeScript basics', 'Typing props', 'Generic components', 'Custom hooks with types'] },
        duration: 1800,
        moduleId: module1_2.id,
        order: 2,
      },
    ],
  });

  // Create quizzes
  const quiz1 = await prisma.quiz.create({
    data: {
      title: 'JavaScript Fundamentals Quiz',
      description: 'Test your understanding of JavaScript basics',
      moduleId: module1_1.id,
      timeLimit: 30,
      passingScore: 70,
      maxAttempts: 3,
      shuffleQuestions: true,
    },
  });

  await prisma.question.createMany({
    data: [
      {
        text: 'What is the output of typeof null in JavaScript?',
        type: QuestionType.MCQ,
        options: JSON.stringify([
          { id: 'a', text: '"null"' },
          { id: 'b', text: '"object"' },
          { id: 'c', text: '"undefined"' },
          { id: 'd', text: '"boolean"' },
        ]),
        answer: 'b',
        explanation: 'In JavaScript, typeof null returns "object". This is a well-known bug from the early days of JS.',
        points: 2,
        quizId: quiz1.id,
        order: 1,
      },
      {
        text: 'Which of the following are valid ES6 features? (Select all that apply)',
        type: QuestionType.MULTIPLE_SELECT,
        options: JSON.stringify([
          { id: 'a', text: 'Arrow functions' },
          { id: 'b', text: 'Classes' },
          { id: 'c', text: 'var keyword' },
          { id: 'd', text: 'Template literals' },
        ]),
        answer: JSON.stringify(['a', 'b', 'd']),
        explanation: 'Arrow functions, classes, and template literals are ES6 features. var was available in ES5.',
        points: 3,
        quizId: quiz1.id,
        order: 2,
      },
      {
        text: 'The await keyword can only be used inside an async function.',
        type: QuestionType.TRUE_FALSE,
        options: JSON.stringify([
          { id: 'true', text: 'True' },
          { id: 'false', text: 'False' },
        ]),
        answer: 'true',
        explanation: 'await can only be used inside functions declared with the async keyword.',
        points: 1,
        quizId: quiz1.id,
        order: 3,
      },
      {
        text: 'What is the correct way to create a Promise that resolves after 1 second?',
        type: QuestionType.FILL_BLANK,
        options: JSON.stringify([]),
        answer: 'new Promise(resolve => setTimeout(resolve, 1000))',
        explanation: 'Use setTimeout inside a Promise constructor to delay resolution.',
        points: 3,
        quizId: quiz1.id,
        order: 4,
      },
    ],
  });
  console.log('Created quizzes with questions');

  // Create tests
  const test1 = await prisma.test.create({
    data: {
      title: 'Module 1 - Mid Module Test',
      description: 'Comprehensive test covering all topics from Module 1',
      type: 'MODULE',
      moduleId: module1_1.id,
      timeLimit: 60,
      passingScore: 60,
      maxAttempts: 2,
    },
  });

  await prisma.question.createMany({
    data: [
      {
        text: 'Write a function that debounces another function.',
        type: QuestionType.CODING,
        options: JSON.stringify([]),
        answer: null,
        explanation: 'Debouncing ensures a function is called only after a certain delay since the last call.',
        points: 10,
        testId: test1.id,
        order: 1,
      },
      {
        text: 'Explain the concept of closure in JavaScript.',
        type: QuestionType.SHORT_ANSWER,
        options: JSON.stringify([]),
        answer: null,
        explanation: 'A closure is the combination of a function bundled together with references to its surrounding state.',
        points: 5,
        testId: test1.id,
        order: 2,
      },
    ],
  });
  console.log('Created tests');

  // Create projects
  await prisma.project.create({
    data: {
      title: 'Personal Portfolio Website',
      description: 'Build a responsive personal portfolio website using React and TypeScript. Showcase your projects, skills, and experience.',
      requirements: ['Responsive design', 'At least 3 project showcases', 'Contact form', 'Dark/light mode toggle'],
      deliverables: ['GitHub repository', 'Live deployment URL', 'README documentation'],
      type: 'MINI',
      courseId: course1.id,
      moduleId: module1_2.id,
      isMandatory: true,
    },
  });

  await prisma.project.create({
    data: {
      title: 'RESTful API with NestJS',
      description: 'Design and implement a complete RESTful API using NestJS with authentication, CRUD operations, and database integration.',
      requirements: ['JWT authentication', 'CRUD endpoints', 'Prisma ORM', 'Input validation', 'API documentation'],
      deliverables: ['API source code', 'Database schema', 'Postman collection', 'Deployment guide'],
      type: 'MINI',
      courseId: course1.id,
      moduleId: module1_3.id,
      isMandatory: true,
    },
  });

  const capstone = await prisma.project.create({
    data: {
      title: 'Full-Stack E-Commerce Platform',
      description: 'Build a complete e-commerce platform with React frontend, NestJS backend, and PostgreSQL database. Include product management, cart, checkout, and admin dashboard.',
      requirements: ['User authentication and authorization', 'Product catalog with search', 'Shopping cart functionality', 'Checkout process', 'Admin dashboard', 'Order management', 'Payment integration (mock)'],
      deliverables: ['Complete source code', 'Database migrations', 'API documentation', 'Deployment scripts', 'User manual'],
      type: 'CAPSTONE',
      courseId: course1.id,
      moduleId: module1_4.id,
      isMandatory: true,
    },
  });
  console.log('Created projects');

  // Create assignments
  await prisma.assignment.create({
    data: {
      title: 'JavaScript Array Methods Practice',
      description: 'Complete a series of exercises using JavaScript array methods (map, filter, reduce, find, some, every)',
      instructions: 'Implement each function in the provided starter code. Each function should use the specified array method.',
      maxMarks: 50,
      moduleId: module1_1.id,
      allowedSubmissionTypes: ['FILE', 'GITHUB'],
    },
  });
  console.log('Created assignments');

  // Create achievements
  const achievements = await Promise.all([
    prisma.achievement.create({
      data: {
        name: 'First Steps',
        description: 'Complete your first lesson',
        icon: '🎯',
        type: AchievementType.BADGE,
        xpPoints: 50,
        criteria: { type: 'lesson_complete', count: 1 },
      },
    }),
    prisma.achievement.create({
      data: {
        name: 'Quiz Master',
        description: 'Score 100% on any quiz',
        icon: '🧠',
        type: AchievementType.BADGE,
        xpPoints: 100,
        criteria: { type: 'quiz_perfect_score', count: 1 },
      },
    }),
    prisma.achievement.create({
      data: {
        name: 'Code Warrior',
        description: 'Complete 10 coding exercises',
        icon: '⚔️',
        type: AchievementType.BADGE,
        xpPoints: 200,
        criteria: { type: 'coding_exercises', count: 10 },
      },
    }),
    prisma.achievement.create({
      data: {
        name: 'Streak Starter',
        description: 'Maintain a 7-day learning streak',
        icon: '🔥',
        type: AchievementType.STREAK,
        xpPoints: 150,
        criteria: { type: 'streak_days', count: 7 },
      },
    }),
    prisma.achievement.create({
      data: {
        name: 'Project Pro',
        description: 'Submit your first project',
        icon: '🚀',
        type: AchievementType.BADGE,
        xpPoints: 300,
        criteria: { type: 'project_submission', count: 1 },
      },
    }),
    prisma.achievement.create({
      data: {
        name: 'Course Complete',
        description: 'Complete an entire course',
        icon: '🎓',
        type: AchievementType.CERTIFICATE,
        xpPoints: 500,
        criteria: { type: 'course_complete', count: 1 },
      },
    }),
  ]);
  console.log('Created', achievements.length, 'achievements');

  // Create enrollments
  await prisma.enrollment.create({
    data: {
      userId: intern1.id,
      courseId: course1.id,
      progress: 0,
    },
  });

  await prisma.enrollment.create({
    data: {
      userId: intern2.id,
      courseId: course2.id,
      progress: 0,
    },
  });

  await prisma.enrollment.create({
    data: {
      userId: intern2.id,
      courseId: course3.id,
      progress: 0,
    },
  });
  console.log('Created enrollments');

  // Create notifications
  await prisma.notification.createMany({
    data: [
      {
        userId: intern1.id,
        title: 'Welcome to InternHub AI',
        message: 'Welcome! Start your learning journey by enrolling in a course.',
        type: 'INFO',
        channel: 'IN_APP',
        link: '/courses',
      },
      {
        userId: intern1.id,
        title: 'New Course Available',
        message: 'Full-Stack Web Development Bootcamp is now available for enrollment.',
        type: 'COURSE',
        channel: 'IN_APP',
        link: '/courses/fullstack-bootcamp',
      },
      {
        userId: intern2.id,
        title: 'Welcome to InternHub AI',
        message: 'Welcome! Explore our advanced courses in cloud computing and ML.',
        type: 'INFO',
        channel: 'IN_APP',
        link: '/courses',
      },
      {
        userId: mentor.id,
        title: 'New Intern Enrolled',
        message: 'Alice Intern has enrolled in your Full-Stack Web Development course.',
        type: 'MENTOR',
        channel: 'IN_APP',
        link: '/mentor/interns',
      },
    ],
  });
  console.log('Created notifications');

  // Create a certificate for demo
  await prisma.certificate.create({
    data: {
      userId: intern1.id,
      courseId: course1.id,
      projectId: capstone.id,
      certificateId: 'CERT-DEMO-2024-001',
      internName: intern1.name!,
      courseName: course1.title,
      projectName: capstone.title,
      status: 'GENERATED',
      completionDate: new Date(),
      metadata: {
        grade: 'A',
        totalModules: 4,
        completedModules: 4,
        totalScore: 92,
      },
    },
  });
  console.log('Created demo certificate');

  // Assign some achievements
  await prisma.userAchievement.create({
    data: {
      userId: intern1.id,
      achievementId: achievements[0].id,
    },
  });

  await prisma.userAchievement.create({
    data: {
      userId: intern1.id,
      achievementId: achievements[4].id,
    },
  });

  await prisma.userAchievement.create({
    data: {
      userId: intern2.id,
      achievementId: achievements[0].id,
    },
  });
  console.log('Assigned achievements to users');

  console.log('Seeding completed successfully!');
  console.log('---');
  console.log('Admin login: admin@internhub.ai / admin123');
  console.log('Mentor login: mentor@internhub.ai / mentor123');
  console.log('Intern login: intern1@internhub.ai / admin123');
  console.log('Intern login: intern2@internhub.ai / admin123');
}

main()
  .catch((e) => {
    console.error('Seeding failed:', e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
