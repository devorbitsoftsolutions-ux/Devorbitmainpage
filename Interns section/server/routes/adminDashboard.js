import express from 'express'
import { authenticate, authorize } from '../middleware/auth.js'
import {
  getSystemStats,
  getUsers,
  getCourses,
  getBatches,
  getRecentActivity,
  getAuditLogs,
} from '../controllers/adminDashboardController.js'

const router = express.Router()

router.get('/stats', authenticate, authorize('admin'), getSystemStats)
router.get('/users', authenticate, authorize('admin'), getUsers)
router.get('/courses', authenticate, authorize('admin'), getCourses)
router.get('/batches', authenticate, authorize('admin'), getBatches)
router.get('/activity', authenticate, authorize('admin'), getRecentActivity)
router.get('/audit-logs', authenticate, authorize('admin'), getAuditLogs)

export default router
