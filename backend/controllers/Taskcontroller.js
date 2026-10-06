import mongoose from 'mongoose';
import Task from '../models/Task.js';
import { loadProjectForMember, normalizeAssignee } from '../utils/projectAccess.js';

const UPDATABLE_FIELDS = ['title', 'description', 'status', 'priority', 'dueDate', 'assignee'];

// Purpose: tell every open board in this project's room that a task changed.
// Data source: req.app.get('io'), set in server.js. Payload is the saved task, or { id } on delete.
// Downstream: useProjectSocket on each client that joined `project:<projectId>`.
// Called only after the Mongo write has succeeded. This function does not touch the database.
const emitToProjectRoom = (req, projectId, eventName, payload) => {
    const io = req.app.get('io');
    if (!io || !projectId) return;
    io.to(`project:${String(projectId)}`).emit(eventName, payload);
};

// Same strings as the Task schema enums. Anything else on the query string is a 400.
const STATUS_FILTERS = ['todo', 'in-progress', 'done'];
const PRIORITY_FILTERS = ['low', 'medium', 'high'];

// Purpose: copy only the fields a member is allowed to change on a task.
// Data source: req.body from PUT /api/tasks/:id. A drag sends { status } only.
// Downstream: Task.findByIdAndUpdate. project is never copied, so a task cannot move boards.
const pickTaskUpdates = (body) => {
    const updates = {};

    for (const field of UPDATABLE_FIELDS) {
        if (body[field] !== undefined) {
            updates[field] = body[field];
        }
    }

    if (updates.dueDate === '') {
        updates.dueDate = null;
    }

    return updates;
};

// Purpose: create one task on a project the caller belongs to.
// Data source: req.body (title, description, status, priority, project, assignee, dueDate).
// Downstream: the board inserts the populated task into the column without a full refetch.
export const createTask = async (req, res) => {
    try {
        const { title, description, status, priority, project, assignee, dueDate } = req.body;

        // Purpose: block create unless the caller is on this project.
        // Data source: project id from the body, user id from the JWT.
        // Downstream: 403/404, or Task.create below.
        const access = await loadProjectForMember(project, req.user._id);
        if (access.error) {
            return res.status(access.error.status).json({ message: access.error.message });
        }

        const normalized = normalizeAssignee(assignee, access.project);
        if (normalized.error) {
            return res.status(normalized.error.status).json({ message: normalized.error.message });
        }

        const task = await Task.create({
            title,
            description,
            status,
            priority,
            project,
            assignee: normalized.assignee,
            dueDate
        });

        await task.populate('assignee', 'name email');

        // toJSON() matches the body POST already returns, so the other board can render the card as-is.
        emitToProjectRoom(req, task.project, 'task:created', task.toJSON());

        res.status(201).json(task);
    } catch (error) {
        res.status(500).json({ message: 'Server error', error: error.message });
    }
};

// Purpose: return tasks on one board for a member of that project.
// Data source: Task collection. The project id is the URL param. status, priority, and
// assignee are optional query params, copied onto the filter only when they were sent.
// Downstream: Board stores the list and Column splits it by status.
// One filter object is an AND: MongoDB matches every field that was copied on.
export const getProjectTasks = async (req, res) => {
    try {
        const projectId = req.params.projectId;
        if (typeof projectId !== 'string' || !mongoose.isValidObjectId(projectId)) {
            return res.status(400).json({ message: 'Invalid project id' });
        }

        const access = await loadProjectForMember(projectId, req.user._id);
        if (access.error) {
            return res.status(access.error.status).json({ message: access.error.message });
        }

        // Copy each query value only when it is a plain string.
        // Task.find must not receive an object: status[$ne]=done becomes the Mongo
        // operator { $ne: 'done' } if the query parser nests brackets.
        const filter = { project: projectId };

        if (req.query.status !== undefined) {
            const status = req.query.status;
            if (typeof status !== 'string' || !STATUS_FILTERS.includes(status)) {
                return res.status(400).json({ message: 'Invalid status' });
            }
            filter.status = status;
        }

        if (req.query.priority !== undefined) {
            const priority = req.query.priority;
            if (typeof priority !== 'string' || !PRIORITY_FILTERS.includes(priority)) {
                return res.status(400).json({ message: 'Invalid priority' });
            }
            filter.priority = priority;
        }

        if (req.query.assignee !== undefined) {
            const assignee = req.query.assignee;
            if (typeof assignee !== 'string' || !mongoose.isValidObjectId(assignee)) {
                return res.status(400).json({ message: 'Invalid assignee' });
            }
            filter.assignee = assignee;
        }

        const tasks = await Task.find(filter)
            .populate('assignee', 'name email');
        res.json(tasks);
    } catch (error) {
        res.status(500).json({ message: 'Server error', error: error.message });
    }
};

// Purpose: change the allowed fields on one task after a membership check.
// Data source: task id from the URL, whitelisted fields from req.body.
// Downstream: Board replaces that one card with the populated response.
export const updateTask = async (req, res) => {
    try {
        if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
            return res.status(404).json({ message: 'Task not found' });
        }

        const existing = await Task.findById(req.params.id);
        if (!existing) {
            return res.status(404).json({ message: 'Task not found' });
        }

        const access = await loadProjectForMember(existing.project, req.user._id);
        if (access.error) {
            return res.status(access.error.status).json({ message: access.error.message });
        }

        const updates = pickTaskUpdates(req.body);

        if (updates.assignee !== undefined) {
            const normalized = normalizeAssignee(updates.assignee, access.project);
            if (normalized.error) {
                return res.status(normalized.error.status).json({ message: normalized.error.message });
            }
            updates.assignee = normalized.assignee;
        }

        const updated = await Task.findByIdAndUpdate(
            req.params.id,
            updates,
            { new: true, runValidators: true }
        ).populate('assignee', 'name email');

        if (!updated) {
            return res.status(404).json({ message: 'Task not found' });
        }

        // The actor's drag already changed their screen. This is what the other browsers apply.
        emitToProjectRoom(req, updated.project, 'task:updated', updated.toJSON());

        res.json(updated);
    } catch (error) {
        res.status(500).json({ message: 'Server error', error: error.message });
    }
};

// Purpose: delete one task after confirming the caller is on its project.
// Data source: task id from the URL, then the task's project field.
// Downstream: Board already removed the card locally; this confirms the delete.
export const deleteTask = async (req, res) => {
    try {
        if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
            return res.status(404).json({ message: 'Task not found' });
        }

        // Load first so a non-member cannot delete a task by guessing its id.
        const existing = await Task.findById(req.params.id);
        if (!existing) {
            return res.status(404).json({ message: 'Task not found' });
        }

        const access = await loadProjectForMember(existing.project, req.user._id);
        if (access.error) {
            return res.status(access.error.status).json({ message: access.error.message });
        }

        await Task.findByIdAndDelete(req.params.id);

        // The id is enough. Listeners remove the card; they do not need the deleted document.
        emitToProjectRoom(req, existing.project, 'task:deleted', { id: String(existing._id) });

        // JSON body (not 204) so fetchWithAuth can always call response.json().
        res.json({ message: 'Task deleted', id: existing._id });
    } catch (error) {
        res.status(500).json({ message: 'Server error', error: error.message });
    }
};

// Purpose: list tasks assigned to the logged-in user, across every project.
// Data source: Task collection filtered by assignee = req.user._id.
// Downstream: Dashboard renders this list and links each card to its board.
export const getMyAssignedTasks = async (req, res) => {
    try {
        const tasks = await Task.find({ assignee: req.user._id })
            .populate('assignee', 'name email')
            .populate('project', 'name');

        res.json(tasks);
    } catch (error) {
        res.status(500).json({ message: 'Server error', error: error.message });
    }
};
