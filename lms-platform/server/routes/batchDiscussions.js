import express from 'express'
import { authenticate } from '../middleware/auth.js'
import { getMessages, sendMessage } from '../controllers/batchDiscussionController.js'

const router = express.Router()

router.get('/batch/:batchId/messages', authenticate, getMessages)
router.post('/batch/:batchId/messages', authenticate, sendMessage)

export default router
