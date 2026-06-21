import express from 'express'
import { authenticate, authorize } from '../middleware/auth.js'
import { prisma } from '../config/db.js'
import {
  getAllInterns,
  getInternById,
  updateIntern,
  assignBatch,
  assignMentor,
  assignMentorByApplicantId,
  suspendIntern,
  reactivateIntern,
  removeIntern,
} from '../controllers/adminInternController.js'

const router = express.Router()

router.get('/courses', authenticate, authorize('admin'), async (req, res) => {
  try {
    const courses = await prisma.course.findMany({ orderBy: { createdAt: 'desc' } })
    res.json(courses)
  } catch (e) {
    res.status(500).json({ message: e.message })
  }
})

router.get('/mentors', authenticate, authorize('admin'), async (req, res) => {
  try {
    const mentors = await prisma.user.findMany({
      where: { role: 'mentor' },
      select: { id: true, name: true, email: true },
      orderBy: { name: 'asc' },
    })
    res.json(mentors)
  } catch (e) {
    res.status(500).json({ message: e.message })
  }
})

router.get('/', authenticate, authorize('admin'), getAllInterns)
router.patch('/:id', authenticate, authorize('admin'), updateIntern)
router.post('/:id/assign-batch', authenticate, authorize('admin'), assignBatch)
router.post('/:id/assign-mentor', authenticate, authorize('admin'), assignMentor)
router.post('/assign-mentor-by-applicant', authenticate, authorize('admin'), assignMentorByApplicantId)
router.post('/:id/suspend', authenticate, authorize('admin'), suspendIntern)
router.post('/:id/reactivate', authenticate, authorize('admin'), reactivateIntern)
router.post('/:id/remove', authenticate, authorize('admin'), removeIntern)
router.get('/:id', authenticate, authorize('admin'), getInternById)

export default router
