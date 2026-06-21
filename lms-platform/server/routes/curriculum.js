import express from 'express'
import { authenticate, authorize } from '../middleware/auth.js'
import upload from '../utils/upload.js'
import {
  createWeek, updateWeek, deleteWeek, reorderWeeks,
  createTopic, updateTopic, deleteTopic, reorderTopics,
  getCurriculum, getMentorCurriculum, getWeekDetail,
  markTopicComplete, getTopicProgress, saveNotes,
  submitQuiz, getQuizAttempts,
  submitAssignment,
  getCourseProgress, getResources,
  trackVideoProgress,
  createModule, updateModule, deleteModule, reorderModules, getModules,
  createTask, updateTask, deleteTask, submitTask, reviewTask,
  createExternalEnv, updateExternalEnv, deleteExternalEnv,
  getSubmissions, gradeSubmission,
} from '../controllers/curriculumController.js'

const router = express.Router()

// Module CRUD (mentor)
router.get('/:courseId/modules', authenticate, authorize('mentor', 'admin'), getModules)
router.post('/:courseId/modules', authenticate, authorize('mentor', 'admin'), createModule)
router.put('/modules/:moduleId', authenticate, authorize('mentor', 'admin'), updateModule)
router.delete('/modules/:moduleId', authenticate, authorize('mentor', 'admin'), deleteModule)
router.put('/:courseId/modules/reorder', authenticate, authorize('mentor', 'admin'), reorderModules)

// Week CRUD (mentor)
router.post('/:courseId/weeks', authenticate, authorize('mentor', 'admin'), createWeek)
router.put('/weeks/:weekId', authenticate, authorize('mentor', 'admin'), updateWeek)
router.delete('/weeks/:weekId', authenticate, authorize('mentor', 'admin'), deleteWeek)
router.put('/:courseId/weeks/reorder', authenticate, authorize('mentor', 'admin'), reorderWeeks)

// Topic CRUD (mentor)
router.post('/weeks/:weekId/topics', authenticate, authorize('mentor', 'admin'), createTopic)
router.put('/topics/:topicId', authenticate, authorize('mentor', 'admin'), updateTopic)
router.delete('/topics/:topicId', authenticate, authorize('mentor', 'admin'), deleteTopic)
router.put('/weeks/:weekId/topics/reorder', authenticate, authorize('mentor', 'admin'), reorderTopics)

// Mentor: Get full curriculum (with drafts, filtered by moduleId)
router.get('/:courseId/mentor', authenticate, authorize('mentor', 'admin'), getMentorCurriculum)

// Student: Get single week detail
router.get('/week/:weekId', authenticate, getWeekDetail)

// Student: Get curriculum (published only + progress)
router.get('/:courseId', authenticate, getCurriculum)
router.get('/:courseId/progress', authenticate, getCourseProgress)
router.get('/:courseId/resources', authenticate, getResources)

// Daily Task CRUD (mentor)
router.post('/weeks/:weekId/tasks', authenticate, authorize('mentor', 'admin'), createTask)
router.put('/tasks/:taskId', authenticate, authorize('mentor', 'admin'), updateTask)
router.delete('/tasks/:taskId', authenticate, authorize('mentor', 'admin'), deleteTask)

// Daily Task submit/review
router.post('/tasks/:taskId/submit', authenticate, authorize('intern'), upload.single('file'), submitTask)
router.put('/tasks/:taskId/review/:userId', authenticate, authorize('mentor', 'admin'), reviewTask)

// External Environment CRUD (mentor)
router.post('/weeks/:weekId/environments', authenticate, authorize('mentor', 'admin'), createExternalEnv)
router.put('/environments/:envId', authenticate, authorize('mentor', 'admin'), updateExternalEnv)
router.delete('/environments/:envId', authenticate, authorize('mentor', 'admin'), deleteExternalEnv)

// Student-only: Topic progress
router.post('/topics/:topicId/complete', authenticate, authorize('intern'), markTopicComplete)
router.get('/topics/:topicId/progress', authenticate, authorize('intern'), getTopicProgress)
router.put('/topics/:topicId/notes', authenticate, authorize('intern'), saveNotes)

// Student-only: Video Progress
router.post('/topics/:topicId/video-progress', authenticate, authorize('intern'), trackVideoProgress)

// Student-only: Quiz
router.post('/topics/:topicId/quiz', authenticate, authorize('intern'), submitQuiz)
router.get('/topics/:topicId/attempts', authenticate, authorize('intern'), getQuizAttempts)

// Student-only: Assignment
router.post('/topics/:topicId/assignment', authenticate, authorize('intern'), upload.single('file'), submitAssignment)

// Mentor-only: Submissions & Grading
router.get('/topics/:topicId/submissions', authenticate, authorize('mentor', 'admin'), getSubmissions)
router.put('/submissions/:submissionId/grade', authenticate, authorize('mentor', 'admin'), gradeSubmission)

export default router
