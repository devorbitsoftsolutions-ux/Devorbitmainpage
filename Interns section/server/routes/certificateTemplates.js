import express from 'express'
import { authenticate, authorize } from '../middleware/auth.js'
import {
  getTemplates,
  getTemplate,
  createTemplate,
  updateTemplate,
  deleteTemplate,
  activateTemplate,
  publishTemplate,
} from '../controllers/certificateTemplateController.js'

const router = express.Router()

router.get('/', authenticate, authorize('admin'), getTemplates)
router.get('/:id', authenticate, authorize('admin'), getTemplate)
router.post('/', authenticate, authorize('admin'), createTemplate)
router.put('/:id', authenticate, authorize('admin'), updateTemplate)
router.delete('/:id', authenticate, authorize('admin'), deleteTemplate)
router.post('/:id/activate', authenticate, authorize('admin'), activateTemplate)
router.post('/:id/publish', authenticate, authorize('admin'), publishTemplate)

export default router
