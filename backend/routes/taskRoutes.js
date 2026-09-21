import express from 'express';
import { createTask, getProjectTasks, updateTask, deleteTask } from '../controllers/Taskcontroller.js';
import { protect } from '../middleware/authmiddleware.js';

const router = express.Router();

router.post('/', protect, createTask);
router.get('/:projectId', protect, getProjectTasks);
router.put('/:id', protect, updateTask);
router.delete('/:id', protect, deleteTask);

export default router;