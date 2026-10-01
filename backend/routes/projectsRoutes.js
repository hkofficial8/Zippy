import express from 'express';
import { createProject, getProjects, updateProject, updateProjectMembers } from '../controllers/projectcontroller.js';
import { protect } from '../middleware/authmiddleware.js';

const router = express.Router();

router.route('/')
    .post(protect, createProject)
    .get(protect, getProjects);

router.put('/:id/members', protect, updateProjectMembers);
router.put('/:id', protect, updateProject);

export default router;
