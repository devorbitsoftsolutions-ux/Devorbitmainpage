import express from 'express';
import { createPost, getPosts, getPost, addReply, vote } from '../controllers/discussionController.js';
import { authenticate } from '../middleware/auth.js';

const router = express.Router();

router.post('/', authenticate, createPost);
router.get('/', authenticate, getPosts);
router.get('/:id', authenticate, getPost);
router.post('/:id/replies', authenticate, addReply);
router.post('/:id/vote', authenticate, vote);

export default router;
