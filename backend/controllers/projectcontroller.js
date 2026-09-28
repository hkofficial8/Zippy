import Project from '../models/Project.js';
import Task from '../models/Task.js';
import { resolveMemberIds } from '../utils/projectAccess.js';

// Purpose: create a project owned by the logged-in user, with optional extra members.
// Data source: req.body name, description, and memberIds. Owner id comes from the JWT.
// Downstream: the sidebar appends the populated project and opens its board.
export const createProject = async (req, res) => {
    try {
        const { name, description, memberIds } = req.body;

        const resolved = await resolveMemberIds(memberIds, req.user._id);
        if (resolved.error) {
            return res.status(resolved.error.status).json({ message: resolved.error.message });
        }

        const project = await Project.create({
            name,
            description,
            owner: req.user._id,
            members: resolved.memberIds
        });

        await project.populate('owner', 'name email');
        await project.populate('members', 'name email');

        res.status(201).json(project);
    } catch (error) {
        res.status(500).json({ message: 'Server error', error: error.message });
    }
};

// Purpose: list projects the logged-in user owns or belongs to.
// Data source: Project collection, filtered by owner or members.
// Downstream: sidebar project list, and the board header uses owner to show Members.
export const getProjects = async (req, res) => {
    try {
        const projects = await Project.find({
            $or: [{ owner: req.user._id }, { members: req.user._id }]
        })
            .populate('owner', 'name email')
            .populate('members', 'name email');

        res.json(projects);
    } catch (error) {
        res.status(500).json({ message: 'Server error', error: error.message });
    }
};

// Purpose: replace a project's member list. Only the owner may do this.
// Data source: memberIds on the body, project id from the URL, owner from the document.
// Downstream: unassigns tasks for anyone removed, then the board stores the populated project.
export const updateProjectMembers = async (req, res) => {
    try {
        const project = await Project.findById(req.params.id);
        if (!project) {
            return res.status(404).json({ message: 'Project not found' });
        }

        if (String(project.owner) !== String(req.user._id)) {
            return res.status(403).json({ message: 'Only the project owner can change members' });
        }

        const resolved = await resolveMemberIds(req.body.memberIds, project.owner);
        if (resolved.error) {
            return res.status(resolved.error.status).json({ message: resolved.error.message });
        }

        const nextIds = resolved.memberIds;
        const removedIds = [];
        for (const memberId of project.members) {
            const id = String(memberId);
            if (!nextIds.includes(id)) {
                removedIds.push(memberId);
            }
        }

        project.members = nextIds;
        await project.save();

        // A person who left the project should not keep tasks assigned to them here.
        if (removedIds.length > 0) {
            await Task.updateMany(
                { project: project._id, assignee: { $in: removedIds } },
                { $set: { assignee: null } }
            );
        }

        await project.populate('owner', 'name email');
        await project.populate('members', 'name email');

        res.json(project);
    } catch (error) {
        res.status(500).json({ message: 'Server error', error: error.message });
    }
};
