import mongoose from 'mongoose';
import Project from '../models/Project.js';
import Task from '../models/Task.js';
import User from '../models/User.js';

const PROJECT_COLORS = ['slate', 'red', 'orange', 'amber', 'green', 'blue', 'purple', 'pink'];

// Purpose: accept only a known swatch, and treat a missing color as slate.
// Data source: the color field on the create or update body.
// Downstream: Project.color, which the sidebar uses for the folder and the row tint.
const colorFromBody = (value) => {
    if (value === undefined || value === null || value === '') return 'slate';
    if (typeof value !== 'string' || !PROJECT_COLORS.includes(value)) return null;
    return value;
};

// Purpose: send the project with member names, not raw user ids.
// Data source: the project document just saved.
// Downstream: the sidebar, board header, and members modal replace that project in state.
const sendPopulatedProject = async (project, res, status = 200) => {
    await project.populate('members.user', 'name email');
    res.status(status).json(project);
};

// Purpose: create a project whose only member is the logged-in user, as owner.
// Data source: req.body name, description, and color. The user id comes from the JWT.
// Downstream: the sidebar appends the populated project and opens its board.
export const createProject = async (req, res) => {
    try {
        const { name, description } = req.body;
        const color = colorFromBody(req.body.color);
        if (!color) {
            return res.status(400).json({ message: 'Invalid color' });
        }

        const project = await Project.create({
            name,
            description,
            color,
            members: [{ user: req.user._id, role: 'owner' }]
        });

        await sendPopulatedProject(project, res, 201);
    } catch (error) {
        res.status(500).json({ message: 'Server error', error: error.message });
    }
};

// Purpose: list projects the logged-in user belongs to, as owner or member.
// Data source: Project collection, filtered by members.user.
// Downstream: sidebar project list. The board reads members[].role to show owner actions.
export const getProjects = async (req, res) => {
    try {
        const projects = await Project.find({ 'members.user': req.user._id })
            .populate('members.user', 'name email');

        res.json(projects);
    } catch (error) {
        res.status(500).json({ message: 'Server error', error: error.message });
    }
};

// Purpose: let the owner change the project title, description, and color.
// Data source: name, description, and color on the body. The project was loaded by requireRole.
// Downstream: the board title and the sidebar swatch use the populated project. Members are not changed here.
export const updateProject = async (req, res) => {
    try {
        const project = req.project;

        if (req.body.name !== undefined) {
            const name = String(req.body.name).trim();
            if (!name) {
                return res.status(400).json({ message: 'Project title is required' });
            }
            project.name = name;
        }

        if (req.body.description !== undefined) {
            project.description = req.body.description;
        }

        if (req.body.color !== undefined) {
            const color = colorFromBody(req.body.color);
            if (!color) {
                return res.status(400).json({ message: 'Invalid color' });
            }
            project.color = color;
        }

        await project.save();
        await sendPopulatedProject(project, res);
    } catch (error) {
        res.status(500).json({ message: 'Server error', error: error.message });
    }
};

// Purpose: delete one project and every task on it.
// Data source: the project loaded by requireRole. Tasks are matched by that project id.
// Downstream: the sidebar drops the project and the client leaves the board.
export const deleteProject = async (req, res) => {
    try {
        const project = req.project;
        await Task.deleteMany({ project: project._id });
        await project.deleteOne();
        res.json({ message: 'Project deleted' });
    } catch (error) {
        res.status(500).json({ message: 'Server error', error: error.message });
    }
};

// Purpose: add an existing user to the project as a member, looked up by email.
// Data source: email on the body, users collection, and the project loaded by requireRole.
// Downstream: the members modal replaces the project. No invite is sent.
export const addProjectMember = async (req, res) => {
    try {
        const project = req.project;
        const email = String(req.body.email || '').trim();
        if (!email) {
            return res.status(400).json({ message: 'Email is required' });
        }

        const escaped = email.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
        const user = await User.findOne({
            email: { $regex: new RegExp(`^${escaped}$`, 'i') }
        });
        if (!user) {
            return res.status(400).json({ message: 'No user with that email' });
        }

        const userId = String(user._id);
        for (const member of project.members) {
            if (String(member.user) === userId) {
                return res.status(400).json({ message: 'That user is already on this project' });
            }
        }

        project.members.push({ user: user._id, role: 'member' });
        await project.save();
        await sendPopulatedProject(project, res);
    } catch (error) {
        res.status(500).json({ message: 'Server error', error: error.message });
    }
};

// Purpose: remove one non-owner from the project and unassign their tasks on it.
// Data source: userId from the URL, the project loaded by requireRole, Task collection.
// Downstream: the members modal and the board drop that person from assignees.
export const removeProjectMember = async (req, res) => {
    try {
        const project = req.project;
        const targetId = String(req.params.userId || '');
        if (!mongoose.Types.ObjectId.isValid(targetId)) {
            return res.status(404).json({ message: 'Member not found' });
        }

        let found = null;
        for (const member of project.members) {
            if (String(member.user) === targetId) {
                found = member;
                break;
            }
        }

        if (!found) {
            return res.status(404).json({ message: 'Member not found' });
        }

        if (found.role === 'owner') {
            return res.status(400).json({ message: 'The owner cannot be removed' });
        }

        project.members.pull(found._id);
        await project.save();

        await Task.updateMany(
            { project: project._id, assignee: targetId },
            { $set: { assignee: null } }
        );

        await sendPopulatedProject(project, res);
    } catch (error) {
        res.status(500).json({ message: 'Server error', error: error.message });
    }
};

// Purpose: transfer ownership to another member. The previous owner becomes a member.
// Data source: userId from the URL, role on the body, project loaded by requireRole.
// Downstream: the members modal updates who sees Add, Remove, and Make owner.
export const updateMemberRole = async (req, res) => {
    try {
        const project = req.project;
        const targetId = String(req.params.userId || '');
        const role = req.body.role;

        if (role !== 'owner' && role !== 'member') {
            return res.status(400).json({ message: 'Role must be owner or member' });
        }

        if (!mongoose.Types.ObjectId.isValid(targetId)) {
            return res.status(404).json({ message: 'Member not found' });
        }

        let found = null;
        for (const member of project.members) {
            if (String(member.user) === targetId) {
                found = member;
                break;
            }
        }

        if (!found) {
            return res.status(404).json({ message: 'Member not found' });
        }

        if (role === 'member' && found.role === 'owner') {
            return res.status(400).json({ message: 'Transfer ownership to another member instead' });
        }

        if (role === 'owner' && found.role !== 'owner') {
            for (const member of project.members) {
                if (member.role === 'owner') {
                    member.role = 'member';
                }
            }
            found.role = 'owner';
        }

        await project.save();
        await sendPopulatedProject(project, res);
    } catch (error) {
        res.status(500).json({ message: 'Server error', error: error.message });
    }
};
