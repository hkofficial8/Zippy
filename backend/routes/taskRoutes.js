import express from 'express';
import { createTask, getProjectTasks, updateTask } from '../controllers/Taskcontroller.js';
import { protect } from '../middleware/authmiddleware.js';

const router = express.Router();

router.post('/', protect, createTask);
router.get('/:projectId', protect, getProjectTasks);
router.put('/:id', protect, updateTask);

export default router;