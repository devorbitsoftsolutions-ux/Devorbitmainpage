export interface User {
  id: string;
  email: string;
  name: string;
  avatar?: string;
  role: Role;
  bio?: string;
  title?: string;
  isActive: boolean;
  createdAt: string;
}

export type Role = "SUPER_ADMIN" | "ADMIN" | "MENTOR" | "REVIEWER" | "INTERN" | "HR" | "GUEST";

export interface Course {
  id: string;
  title: string;
  description: string;
  thumbnail?: string;
  category?: string;
  level: "BEGINNER" | "INTERMEDIATE" | "ADVANCED" | "EXPERT";
  duration?: string;
  tags: string[];
  requirements: string[];
  mentorId?: string;
  mentor?: User;
  isPublished: boolean;
  isArchived: boolean;
  order: number;
  modules?: Module[];
  enrollments?: Enrollment[];
  createdAt: string;
}

export interface Module {
  id: string;
  title: string;
  description?: string;
  courseId: string;
  course?: Course;
  order: number;
  isLocked: boolean;
  isPublished: boolean;
  scheduledDate?: string;
  prerequisiteId?: string;
  lessons?: Lesson[];
  quizzes?: Quiz[];
  tests?: Test[];
  projects?: Project[];
  createdAt: string;
}

export interface Lesson {
  id: string;
  title: string;
  description?: string;
  type: "VIDEO" | "READING" | "CODING" | "ASSIGNMENT" | "QUIZ";
  content?: any;
  videoUrl?: string;
  videoProvider?: string;
  duration?: number;
  moduleId: string;
  module?: Module;
  order: number;
  isPublished: boolean;
  resources?: Resource[];
  createdAt: string;
}

export interface Resource {
  id: string;
  title: string;
  type: string;
  url?: string;
  fileSize?: number;
  lessonId?: string;
  createdAt: string;
}

export interface Quiz {
  id: string;
  title: string;
  description?: string;
  moduleId: string;
  module?: Module;
  timeLimit?: number;
  passingScore: number;
  maxAttempts: number;
  shuffleQuestions: boolean;
  isPublished: boolean;
  questions?: Question[];
  quizAttempts?: QuizAttempt[];
  createdAt: string;
}

export interface Question {
  id: string;
  text: string;
  type: "MCQ" | "MULTIPLE_SELECT" | "TRUE_FALSE" | "FILL_BLANK" | "SHORT_ANSWER" | "CODING";
  options?: any;
  answer?: string;
  explanation?: string;
  points: number;
  quizId?: string;
  testId?: string;
  order: number;
}

export interface QuizAttempt {
  id: string;
  quizId: string;
  userId: string;
  answers?: any;
  score?: number;
  passed?: boolean;
  startedAt: string;
  completedAt?: string;
}

export interface Test {
  id: string;
  title: string;
  description?: string;
  type: string;
  moduleId: string;
  module?: Module;
  timeLimit?: number;
  passingScore: number;
  maxAttempts: number;
  isPublished: boolean;
  questions?: Question[];
  testAttempts?: TestAttempt[];
}

export interface TestAttempt {
  id: string;
  testId: string;
  userId: string;
  answers?: any;
  score?: number;
  passed?: boolean;
  startedAt: string;
  completedAt?: string;
}

export interface Assignment {
  id: string;
  title: string;
  description: string;
  instructions?: string;
  dueDate?: string;
  maxMarks: number;
  rubric?: any;
  allowedSubmissionTypes: string[];
  moduleId?: string;
  lessonId?: string;
  submissions?: Submission[];
  createdAt: string;
}

export interface Submission {
  id: string;
  assignmentId: string;
  assignment?: Assignment;
  userId: string;
  user?: User;
  type: string;
  content?: string;
  fileUrl?: string;
  marks?: number;
  feedback?: string;
  status: string;
  submittedAt: string;
  reviewedAt?: string;
  reviewerId?: string;
}

export interface Project {
  id: string;
  title: string;
  description: string;
  requirements: string[];
  deliverables: string[];
  rubric?: any;
  dueDate?: string;
  type: "MINI" | "MODULE" | "CAPSTONE";
  courseId: string;
  course?: Course;
  moduleId?: string;
  module?: Module;
  isMandatory: boolean;
  projectSubmissions?: ProjectSubmission[];
}

export interface ProjectSubmission {
  id: string;
  projectId: string;
  project?: Project;
  userId: string;
  user?: User;
  status: "ASSIGNED" | "IN_PROGRESS" | "SUBMITTED" | "REVIEW" | "APPROVED" | "REJECTED" | "REVISION";
  githubUrl?: string;
  fileUrl?: string;
  liveUrl?: string;
  notes?: string;
  submittedAt?: string;
  reviews?: ProjectReview[];
}

export interface ProjectReview {
  id: string;
  submissionId: string;
  reviewerId: string;
  reviewer?: User;
  decision: "APPROVED" | "REJECTED" | "REVISION";
  score?: number;
  strengths: string[];
  weaknesses: string[];
  recommendations: string[];
  feedback?: string;
  aiReview?: any;
  isAiReview: boolean;
}

export interface Certificate {
  id: string;
  userId: string;
  user?: User;
  courseId?: string;
  projectId?: string;
  certificateId: string;
  internName: string;
  courseName: string;
  projectName?: string;
  completionDate: string;
  status: "LOCKED" | "READY" | "GENERATED" | "REVOKED";
  metadata?: any;
}

export interface Enrollment {
  id: string;
  userId: string;
  courseId: string;
  course?: Course;
  progress: number;
  startedAt: string;
  completedAt?: string;
}

export interface Discussion {
  id: string;
  title: string;
  content: string;
  userId: string;
  user?: User;
  courseId?: string;
  moduleId?: string;
  lessonId?: string;
  isPinned: boolean;
  isLocked: boolean;
  comments?: Comment[];
  createdAt: string;
}

export interface Comment {
  id: string;
  content: string;
  userId: string;
  user?: User;
  discussionId: string;
  parentId?: string;
  upvotes: number;
}

export interface Notification {
  id: string;
  userId: string;
  title: string;
  message: string;
  type: string;
  channel: string;
  link?: string;
  read: boolean;
  createdAt: string;
}

export interface Achievement {
  id: string;
  name: string;
  description?: string;
  icon?: string;
  type: string;
  xpPoints: number;
  criteria?: any;
  earned?: boolean;
  earnedAt?: string;
}

export interface Workspace {
  id: string;
  userId: string;
  provider: string;
  workspaceUrl?: string;
  containerImage?: string;
  resources?: any;
  isActive: boolean;
  expiresAt?: string;
}

export interface Analytics {
  activeInterns: number;
  completionRate: number;
  averageScore: number;
  projectSuccessRate: number;
  totalCourses: number;
  totalEnrollments: number;
  totalCertificates: number;
  courseAnalytics: {
    courseId: string;
    courseName: string;
    enrolled: number;
    completed: number;
    averageProgress: number;
  }[];
}

export interface PaginatedResponse<T> {
  data: T[];
  total: number;
  page: number;
  limit: number;
  totalPages: number;
}
