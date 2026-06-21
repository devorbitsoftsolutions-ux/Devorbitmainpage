import express from 'express';
import { authenticate, authorize } from '../middleware/auth.js';
import { syncEnrollment, syncEnrollmentStatus, syncEnrollmentBatch, syncBatch, deleteSync } from '../controllers/enrollmentController.js';

const router = express.Router();

router.post('/sync', authenticate, authorize('admin'), syncEnrollment);
router.post('/sync-status', authenticate, authorize('admin'), syncEnrollmentStatus);
router.post('/sync-batch', authenticate, authorize('admin'), syncEnrollmentBatch);
router.post('/sync-batch', authenticate, authorize('admin'), syncBatch);
router.post('/sync-delete', authenticate, authorize('admin'), deleteSync);

export default router;
