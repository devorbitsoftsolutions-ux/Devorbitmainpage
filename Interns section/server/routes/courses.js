import express from 'express';
import {
  getMyCourse, getCourseModules, getModule, completeModule, upsertModule,
} from '../controllers/courseController.js';
import { authenticate, authorize } from '../middleware/auth.js';

const router = express.Router();

router.get('/my', authenticate, getMyCourse);
router.get('/:courseId/modules', authenticate, getCourseModules);
router.get('/:courseId/modules/:weekNumber', authenticate, getModule);
router.post('/:courseId/modules/:weekNumber/complete', authenticate, authorize('intern'), completeModule);
router.put('/:courseId/modules', authenticate, authorize('mentor'), upsertModule);

export default router;
