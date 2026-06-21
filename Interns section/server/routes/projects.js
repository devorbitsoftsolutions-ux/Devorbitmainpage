import express from 'express';
import { submitProject, getMyProjects, getCourseProjects, reviewProject } from '../controllers/projectController.js';
import { authenticate, authorize } from '../middleware/auth.js';
import upload from '../utils/upload.js';

const router = express.Router();

router.post('/', authenticate, authorize('intern'), upload.single('file'), submitProject);
router.get('/my', authenticate, getMyProjects);
router.get('/course/:courseId', authenticate, authorize('mentor'), getCourseProjects);
router.put('/:projectId/review', authenticate, authorize('mentor'), reviewProject);

export default router;
