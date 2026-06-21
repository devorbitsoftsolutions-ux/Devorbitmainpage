import express from 'express'
import { authenticate, authorize } from '../middleware/auth.js'
import { getAccessStatus } from '../middleware/checkAccess.js'
import {
  getInterns,
  uploadInterns,
  approveIntern,
  suspendIntern,
  reactivateIntern,
  removeIntern,
  searchInterns,
} from '../controllers/internManagementController.js'

const router = express.Router()

// Access status check — must be before /:courseId/interns to avoid route shadowing
router.get('/interns/:courseId/access-status', authenticate, getAccessStatus)

// Mentor: list/search interns for a course
router.get('/:courseId/interns', authenticate, authorize('mentor', 'admin'), getInterns)
router.get('/:courseId/interns/search', authenticate, authorize('mentor', 'admin'), searchInterns)

// Mentor: CSV upload
router.post('/:courseId/interns/upload', authenticate, authorize('mentor', 'admin'), uploadInterns)

// Mentor: access control actions
router.put('/interns/:enrollmentId/approve', authenticate, authorize('mentor', 'admin'), approveIntern)
router.put('/interns/:enrollmentId/suspend', authenticate, authorize('mentor', 'admin'), suspendIntern)
router.put('/interns/:enrollmentId/reactivate', authenticate, authorize('mentor', 'admin'), reactivateIntern)
router.delete('/interns/:enrollmentId/remove', authenticate, authorize('mentor', 'admin'), removeIntern)

export default router
