import express from 'express'
import { authenticate, authorize } from '../middleware/auth.js'
import {
  getAnnouncements, createAnnouncement, updateAnnouncement, deleteAnnouncement, togglePin,
} from '../controllers/announcementController.js'

const router = express.Router()

router.get('/batches/:batchId/announcements', authenticate, getAnnouncements)
router.post('/batches/:batchId/announcements', authenticate, authorize('mentor', 'admin'), createAnnouncement)
router.put('/announcements/:id', authenticate, authorize('mentor', 'admin'), updateAnnouncement)
router.delete('/announcements/:id', authenticate, authorize('mentor', 'admin'), deleteAnnouncement)
router.post('/announcements/:id/toggle-pin', authenticate, authorize('mentor', 'admin'), togglePin)

export default router
