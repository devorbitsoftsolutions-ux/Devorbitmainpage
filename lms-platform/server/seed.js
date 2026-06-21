import mongoose from 'mongoose';
import bcrypt from 'bcryptjs';
import { MongoMemoryServer } from 'mongodb-memory-server';
import dotenv from 'dotenv';
dotenv.config();

async function getMongoUri() {
  const uri = process.env.MONGO_URI || 'mongodb://localhost:27017/lms';
  try {
    await mongoose.connect(uri, { serverSelectionTimeoutMS: 2000 });
    await mongoose.disconnect();
    return uri;
  } catch {
    console.warn('MongoDB not available, using in-memory server...');
    const mongoServer = await MongoMemoryServer.create();
    return mongoServer.getUri();
  }
}

const UserSchema = new mongoose.Schema({
  name: String, email: String, password: String, role: String,
  profilePhoto: String, linkedinUrl: String,
  courseEnrolled: { type: mongoose.Schema.Types.ObjectId, ref: 'Course' },
  mentorId: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
}, { timestamps: true });

const CourseSchema = new mongoose.Schema({
  title: String, description: String,
  mentorId: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
  modules: [{
    weekNumber: Number, title: String, videoUrl: String,
    theoryContent: String, quizLink: String, labLink: String, published: Boolean,
  }],
  startDate: Date, endDate: Date, cohort: String,
}, { timestamps: true });

const DiscussionSchema = new mongoose.Schema({
  courseId: { type: mongoose.Schema.Types.ObjectId, ref: 'Course' },
  authorId: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
  isAnonymous: Boolean, title: String, body: String,
  tags: [String],
  votes: [{ userId: { type: mongoose.Schema.Types.ObjectId }, value: Number }],
  replies: [{
    authorId: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
    body: String,
    votes: [{ userId: { type: mongoose.Schema.Types.ObjectId }, value: Number }],
    createdAt: { type: Date, default: Date.now },
  }],
}, { timestamps: true });

const User = mongoose.model('User', UserSchema);
const Course = mongoose.model('Course', CourseSchema);
const Discussion = mongoose.model('Discussion', DiscussionSchema);

async function seed() {
  const uri = await getMongoUri();
  await mongoose.connect(uri);
  console.log('Connected to MongoDB');

  // Clear existing data
  await User.deleteMany({});
  await Course.deleteMany({});
  await Discussion.deleteMany({});

  // Create mentor
  const mentor = await User.create({
    name: 'Dr. Sarah Chen',
    email: 'mentor@lms.com',
    password: 'password123',
    role: 'mentor',
    profilePhoto: 'https://i.pravatar.cc/150?u=sarah',
    linkedinUrl: 'https://linkedin.com/in/sarahchen',
  });
  console.log('Mentor created:', mentor.email);

  // Create course
  const course = await Course.create({
    title: 'Full Stack Web Development Internship',
    description: 'A comprehensive 8-week internship program covering modern web development from frontend to backend.',
    mentorId: mentor._id,
    cohort: 'Summer 2026',
    startDate: new Date('2026-06-01'),
    endDate: new Date('2026-07-31'),
    modules: [
      {
        weekNumber: 1, title: 'JavaScript Fundamentals',
        videoUrl: 'https://www.youtube.com/embed/W6NZfCO5SIk',
        theoryContent: `# JavaScript Fundamentals\n\nJavaScript is a versatile programming language...\n\n## Key Concepts\n- Variables & Data Types\n- Functions & Scope\n- Arrays & Objects\n- DOM Manipulation\n- Event Handling`,
        quizLink: 'https://example.com/quiz/week1',
        labLink: 'https://codesandbox.io/',
        published: true,
      },
      {
        weekNumber: 2, title: 'React Basics',
        videoUrl: 'https://www.youtube.com/embed/Ke90Tje7VS0',
        theoryContent: `# React.js Fundamentals\n\nReact is a JavaScript library for building user interfaces...\n\n## Topics\n- Components & Props\n- State & Lifecycle\n- Hooks (useState, useEffect)\n- Event Handling\n- Conditional Rendering`,
        quizLink: 'https://example.com/quiz/week2',
        labLink: 'https://codesandbox.io/',
        published: true,
      },
      {
        weekNumber: 3, title: 'Node.js & Express',
        videoUrl: 'https://www.youtube.com/embed/Oe421EPjeBE',
        theoryContent: `# Node.js & Express\n\nNode.js allows you to run JavaScript on the server...\n\n## Topics\n- RESTful APIs\n- Express.js Framework\n- Middleware\n- Database Integration`,
        quizLink: 'https://example.com/quiz/week3',
        labLink: 'https://replit.com/',
        published: true,
      },
      {
        weekNumber: 4, title: 'MongoDB & Databases',
        videoUrl: 'https://www.youtube.com/embed/ofme2o29ngU',
        theoryContent: `# MongoDB & Database Design\n\nMongoDB is a NoSQL database...\n\n## Topics\n- Document Model\n- CRUD Operations\n- Aggregation Pipeline\n- Schema Design\n- Indexing`,
        quizLink: 'https://example.com/quiz/week4',
        labLink: 'https://replit.com/',
        published: false,
      },
      {
        weekNumber: 5, title: 'Authentication & Security',
        videoUrl: '',
        theoryContent: `# Authentication & Security\n\nSecuring your web application is critical...\n\n## Topics\n- JWT Authentication\n- Password Hashing\n- Role-based Access Control\n- Input Validation`,
        quizLink: '',
        labLink: '',
        published: false,
      },
    ],
  });
  console.log('Course created:', course.title);

  // Create interns
  const interns = await User.create([
    { name: 'Alice Johnson', email: 'alice@test.com', password: 'password123', role: 'intern', courseEnrolled: course._id, mentorId: mentor._id, linkedinUrl: 'https://linkedin.com/in/alice' },
    { name: 'Bob Smith', email: 'bob@test.com', password: 'password123', role: 'intern', courseEnrolled: course._id, mentorId: mentor._id },
    { name: 'Charlie Brown', email: 'charlie@test.com', password: 'password123', role: 'intern', courseEnrolled: course._id, mentorId: mentor._id },
    { name: 'Diana Prince', email: 'diana@test.com', password: 'password123', role: 'intern', courseEnrolled: course._id, mentorId: mentor._id },
    { name: 'Eve Adams', email: 'eve@test.com', password: 'password123', role: 'intern', courseEnrolled: course._id, mentorId: mentor._id },
  ]);
  console.log(`${interns.length} interns created`);

  // Sample discussions
  await Discussion.create([
    {
      courseId: course._id, authorId: interns[0]._id,
      title: 'Tips for understanding closures in JavaScript?',
      body: 'I am struggling with the concept of closures. Can someone explain with a simple example?',
      tags: ['javascript', 'week1', 'closures'],
      replies: [
        { authorId: interns[1]._id, body: 'Think of a closure as a function that remembers its outer variables even after the outer function has returned. Here is a simple example: function outer(x) { return function(y) { return x + y; } }' },
        { authorId: interns[2]._id, body: 'Great explanation! I would also recommend watching the video on week 1 again - it helped me a lot.' },
      ],
    },
    {
      courseId: course._id, authorId: interns[3]._id, isAnonymous: true,
      title: 'Having trouble setting up React environment',
      body: 'I keep getting errors when trying to create a new React app. Has anyone faced this?',
      tags: ['react', 'week2', 'setup'],
      replies: [
        { authorId: interns[0]._id, body: 'Try using `npx create-react-app my-app` instead of npm. Make sure Node.js is updated to v18+' },
      ],
    },
  ]);
  console.log('Sample discussions created');

  console.log('\n--- Seed complete ---');
  console.log('Mentor login: mentor@lms.com / password123');
  console.log('Intern login: alice@test.com / password123 (or any intern)');

  await mongoose.disconnect();
}

seed().catch(err => { console.error(err); process.exit(1); });
