import express from 'express';
import {
    createProject,
    getProjects,
    updateProject,
    deleteProject,
    addProjectMember,
    removeProjectMember,
    updateMemberRole
} from '../controllers/projectcontroller.js';
import { protect } from '../middleware/authmiddleware.js';
import { requireRole } from '../middleware/requireRole.js';

const router = express.Router();

router.route('/')
    .post(protect, createProject)
    .get(protect, getProjects);

// Member routes sit above /:id so "members" is not treated as a project id.
router.post('/:id/members', protect, requireRole('owner'), addProjectMember);
router.delete('/:id/members/:userId', protect, requireRole('owner'), removeProjectMember);
router.patch('/:id/members/:userId', protect, requireRole('owner'), updateMemberRole);

router.route('/:id')
    .put(protect, requireRole('owner'), updateProject)
    .delete(protect, requireRole('owner'), deleteProject);

export default router;
