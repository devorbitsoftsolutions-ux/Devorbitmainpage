import express from 'express';
import { sendMessage, getMentorMessages } from '../controllers/notificationController.js';
import { getInternDetail, getMentorDashboard, getMentorBatches, getMentorCourses } from '../controllers/mentorController.js';
import { getCourseProjects } from '../controllers/projectController.js';
import { getCourseFeedback } from '../controllers/feedbackController.js';
import { getCourseModules } from '../controllers/courseController.js';
import { authenticate, authorize } from '../middleware/auth.js';

const router = express.Router();

router.get('/dashboard', authenticate, authorize('mentor', 'admin'), getMentorDashboard);
router.get('/batches', authenticate, authorize('mentor', 'admin'), getMentorBatches);
router.get('/courses', authenticate, authorize('mentor', 'admin'), getMentorCourses);
router.get('/interns/:id', authenticate, authorize('mentor', 'admin'), getInternDetail);
router.post('/messages', authenticate, authorize('mentor', 'admin'), sendMessage);
router.get('/messages', authenticate, authorize('mentor', 'admin'), getMentorMessages);
router.get('/projects/:courseId', authenticate, authorize('mentor', 'admin'), getCourseProjects);

export default router;
