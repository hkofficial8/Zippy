import Task from '../models/Task.js';

export const createTask = async (req, res) => {
    try {
        const { title, description, status, priority, project, assignee, dueDate } = req.body;
        const task = await Task.create({
            title,
            description,
            status,
            priority,
            project,
            assignee,
            dueDate
        });
        res.status(201).json(task);
    } catch (error) {
        res.status(500).json({ message: 'Server error', error: error.message });
    }
};

export const getProjectTasks = async (req, res) => {
    try {
        const tasks = await Task.find({ project: req.params.projectId })
            .populate('assignee', 'name email');
        res.json(tasks);
    } catch (error) {
        res.status(500).json({ message: 'Server error', error: error.message });
    }
};

export const updateTask = async (req, res) => {
    try {
        const updated = await Task.findByIdAndUpdate(
            req.params.id,
            req.body,
            { new: true, runValidators: true }
        ).populate('assignee', 'name email');

        if (!updated) {
            return res.status(404).json({ message: 'Task not found' });
        }

        res.json(updated);
    } catch (error) {
        res.status(500).json({ message: 'Server error', error: error.message });
    }
};

export const deleteTask = async (req, res) => {
    try {
        const deleted = await Task.findByIdAndDelete(req.params.id);

        if (!deleted) {
            return res.status(404).json({ message: 'Task not found' });
        }

        // JSON body (not 204) so fetchWithAuth can always call response.json().
        res.json({ message: 'Task deleted', id: deleted._id });
    } catch (error) {
        res.status(500).json({ message: 'Server error', error: error.message });
    }
};
