import express from 'express';
import { createProject, getProjects } from '../controllers/projectcontroller.js';
import { protect } from '../middleware/authmiddleware.js';

const router = express.Router();

router.route('/')
    .post(protect, createProject)
    .get(protect, getProjects);

export default router;
