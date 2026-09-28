import express from 'express';
import { createTask, getProjectTasks, updateTask, deleteTask, getMyAssignedTasks } from '../controllers/Taskcontroller.js';
import { protect } from '../middleware/authmiddleware.js';

const router = express.Router();

router.post('/', protect, createTask);
// Registered before /:projectId so "assigned" is not treated as a project id.
router.get('/assigned/me', protect, getMyAssignedTasks);
router.get('/:projectId', protect, getProjectTasks);
router.put('/:id', protect, updateTask);
router.delete('/:id', protect, deleteTask);

export default router;