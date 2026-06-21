import express from 'express';
import { submitFeedback, getMyFeedback, getCourseFeedback } from '../controllers/feedbackController.js';
import { authenticate, authorize } from '../middleware/auth.js';

const router = express.Router();

router.post('/', authenticate, authorize('intern'), submitFeedback);
router.get('/my', authenticate, getMyFeedback);
router.get('/course/:courseId', authenticate, authorize('mentor'), getCourseFeedback);

export default router;
