import express from 'express'
import { authenticate, authorize } from '../middleware/auth.js'
import {
  getBatches, getBatchById, createBatch, updateBatch, deleteBatch,
  getMentors, createMentor, updateMentor, deleteMentor,
  assignMentorToBatch, removeMentorFromBatch, resetMentorPassword,
  getInterns, createIntern, updateIntern, deleteIntern, resetInternPassword,
  enrollIntern, unenrollIntern, transferIntern,
} from '../controllers/adminManagementController.js'

const router = express.Router()

// Batch management
router.get('/batches', authenticate, authorize('admin'), getBatches)
router.get('/batches/:id', authenticate, authorize('admin'), getBatchById)
router.post('/batches', authenticate, authorize('admin'), createBatch)
router.put('/batches/:id', authenticate, authorize('admin'), updateBatch)
router.delete('/batches/:id', authenticate, authorize('admin'), deleteBatch)

// Mentor management
router.get('/mentors', authenticate, authorize('admin'), getMentors)
router.post('/mentors', authenticate, authorize('admin'), createMentor)
router.put('/mentors/:id', authenticate, authorize('admin'), updateMentor)
router.delete('/mentors/:id', authenticate, authorize('admin'), deleteMentor)
router.post('/mentors/assign-batch', authenticate, authorize('admin'), assignMentorToBatch)
router.post('/mentors/remove-batch', authenticate, authorize('admin'), removeMentorFromBatch)
router.post('/mentors/reset-password', authenticate, authorize('admin'), resetMentorPassword)

// Intern management
router.get('/interns', authenticate, authorize('admin'), getInterns)
router.post('/interns', authenticate, authorize('admin'), createIntern)
router.put('/interns/:id', authenticate, authorize('admin'), updateIntern)
router.delete('/interns/:id', authenticate, authorize('admin'), deleteIntern)
router.post('/interns/enroll', authenticate, authorize('admin'), enrollIntern)
router.post('/interns/unenroll', authenticate, authorize('admin'), unenrollIntern)
router.post('/interns/transfer', authenticate, authorize('admin'), transferIntern)
router.post('/interns/reset-password', authenticate, authorize('admin'), resetInternPassword)

export default router
