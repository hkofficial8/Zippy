import mongoose from 'mongoose';
import Project from '../models/Project.js';

// Purpose: allow the request only when the logged-in user has this role on the project.
// Data source: project id from the URL, user id from the JWT (req.user, set by protect).
// Downstream: owner-only project and member controllers. They read req.project instead of loading again.
export const requireRole = (role) => {
    return async (req, res, next) => {
        try {
            if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
                return res.status(404).json({ message: 'Project not found' });
            }

            const project = await Project.findById(req.params.id);
            if (!project) {
                return res.status(404).json({ message: 'Project not found' });
            }

            const userId = String(req.user._id);
            let entry = null;
            for (const member of project.members) {
                if (String(member.user) === userId) {
                    entry = member;
                    break;
                }
            }

            if (!entry || entry.role !== role) {
                return res.status(403).json({ message: 'Only the project owner can do this' });
            }

            req.project = project;
            return next();
        } catch (error) {
            return res.status(500).json({ message: 'Server error', error: error.message });
        }
    };
};
