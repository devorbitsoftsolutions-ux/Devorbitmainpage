import express from 'express'
import { authenticate, authorize } from '../middleware/auth.js'
import {
  getMentorAnalytics,
  getCourseAnalytics,
  getBatchAnalytics,
} from '../controllers/analyticsController.js'

const router = express.Router()

router.get('/mentor/:mentorId', authenticate, authorize('mentor', 'admin'), getMentorAnalytics)
router.get('/course/:courseId', authenticate, authorize('mentor', 'admin'), getCourseAnalytics)
router.get('/batch/:batchId', authenticate, authorize('mentor', 'admin'), getBatchAnalytics)

export default router
