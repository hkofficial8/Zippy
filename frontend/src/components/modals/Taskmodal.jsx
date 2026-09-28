// src/components/modals/TaskModal.jsx
import { useState, useEffect } from 'react';
import { fetchWithAuth } from '../../services/api.js';
import { notify } from '../../notify.js';

const EMPTY_FORM = {
    title: '',
    description: '',
    status: 'todo',
    priority: 'medium',
    dueDate: '',
    assignee: '',
};

// Purpose: turn a Mongo date into the YYYY-MM-DD string an <input type="date"> needs.
// Data source: task.dueDate on the task document (ISO string or Date).
// Downstream: formData.dueDate, which the PUT body sends back.
const toDateInputValue = (value) => {
    if (!value) return '';
    const date = new Date(value);
    if (Number.isNaN(date.getTime())) return '';
    const year = date.getFullYear();
    const month = String(date.getMonth() + 1).padStart(2, '0');
    const day = String(date.getDate()).padStart(2, '0');
    return `${year}-${month}-${day}`;
};

export const TaskModal = ({
    isOpen,
    onClose,
    activeProjectId,
    defaultStatus = 'todo',
    editingTask = null,
    onTaskCreated,
    onTaskUpdated,
    members = [],
}) => {
    const [formData, setFormData] = useState(EMPTY_FORM);
    const [submitting, setSubmitting] = useState(false);
    const isEditing = Boolean(editingTask);

    useEffect(() => {
        if (!isOpen) return;

        if (editingTask) {
            let assigneeId = '';
            if (editingTask.assignee && editingTask.assignee._id) {
                assigneeId = String(editingTask.assignee._id);
            } else if (editingTask.assignee) {
                assigneeId = String(editingTask.assignee);
            }

            setFormData({
                title: editingTask.title || '',
                description: editingTask.description || '',
                status: editingTask.status || 'todo',
                priority: editingTask.priority || 'medium',
                dueDate: toDateInputValue(editingTask.dueDate),
                assignee: assigneeId,
            });
            return;
        }

        setFormData({
            ...EMPTY_FORM,
            status: defaultStatus,
        });
    }, [isOpen, editingTask, defaultStatus]);

    if (!isOpen) return null;

    const handleSubmit = async (e) => {
        e.preventDefault();
        if (!formData.title.trim()) return;

        setSubmitting(true);
        try {
            if (isEditing) {
                // Purpose: save title, description, status, priority, due date, and assignee for one card.
                // Data source: this form. project is omitted so the task stays on its board.
                // Downstream: onTaskUpdated hands the PUT response to Board, which replaces that card.
                const updatedTask = await fetchWithAuth(`/tasks/${editingTask._id}`, {
                    method: 'PUT',
                    body: JSON.stringify({
                        title: formData.title.trim(),
                        description: formData.description,
                        status: formData.status,
                        priority: formData.priority,
                        dueDate: formData.dueDate || null,
                        assignee: formData.assignee || null,
                    }),
                });

                notify.success('Ticket updated');
                onTaskUpdated?.(updatedTask);
                onClose();
                return;
            }

            const payload = {
                title: formData.title.trim(),
                description: formData.description,
                status: formData.status,
                priority: formData.priority,
                project: activeProjectId,
                assignee: formData.assignee || null,
            };
            if (formData.dueDate) {
                payload.dueDate = formData.dueDate;
            }

            const newTask = await fetchWithAuth('/tasks', {
                method: 'POST',
                body: JSON.stringify(payload),
            });

            notify.success('Ticket created');
            onTaskCreated(newTask);
            onClose();
            setFormData({ ...EMPTY_FORM });
        } catch (err) {
            notify.error(err.message || (isEditing ? 'Could not update ticket.' : 'Could not create ticket.'));
        } finally {
            setSubmitting(false);
        }
    };

    return (
        <div className="fixed inset-0 bg-slate-900/40 backdrop-blur-sm z-50 flex items-center justify-center p-4">
            <div className="bg-white border border-slate-100 rounded-2xl max-w-md w-full p-6 shadow-xl transition-all">
                {/* Header */}
                <div className="flex justify-between items-center mb-5 pb-3 border-b border-slate-100">
                    <div>
                        <h3 className="text-lg font-bold text-slate-800">
                            {isEditing ? 'Edit Ticket' : 'Add New Ticket'}
                        </h3>
                        <p className="text-xs text-slate-400">
                            {isEditing ? 'Update this task card' : 'Fill in details to create a task card'}
                        </p>
                    </div>
                    <button
                        type="button"
                        onClick={onClose}
                        disabled={submitting}
                        className="text-slate-400 hover:text-slate-600 font-bold text-sm w-7 h-7 rounded-full hover:bg-slate-100 flex items-center justify-center transition-colors disabled:opacity-50"
                    >
                        ✕
                    </button>
                </div>

                {/* Form Body */}
                <form onSubmit={handleSubmit} className="space-y-4">
                    <div>
                        <label className="block text-xs font-semibold text-slate-700 mb-1">Task Title *</label>
                        <input
                            type="text"
                            required
                            value={formData.title}
                            onChange={(e) => setFormData({ ...formData, title: e.target.value })}
                            placeholder="e.g. Redesign Checkout Flow"
                            className="w-full px-3.5 py-2 text-xs bg-slate-50 border border-slate-200 rounded-lg text-slate-800 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-purple-500/20 focus:border-purple-500 transition-all font-medium"
                        />
                    </div>

                    <div>
                        <label className="block text-xs font-semibold text-slate-700 mb-1">Description</label>
                        <textarea
                            rows="3"
                            value={formData.description}
                            onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                            placeholder="Briefly describe sub-tasks or specs..."
                            className="w-full px-3.5 py-2 text-xs bg-slate-50 border border-slate-200 rounded-lg text-slate-800 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-purple-500/20 focus:border-purple-500 transition-all font-medium resize-none"
                        />
                    </div>

                    <div className="grid grid-cols-2 gap-3">
                        <div>
                            <label className="block text-xs font-semibold text-slate-700 mb-1">Status</label>
                            <select
                                value={formData.status}
                                onChange={(e) => setFormData({ ...formData, status: e.target.value })}
                                className="w-full px-3 py-2 text-sm bg-white border border-slate-200 rounded-lg font-medium focus:outline-none focus:ring-2 focus:ring-purple-500"
                            >
                                <option value="todo">Todo</option>
                                <option value="in-progress">In Progress</option>
                                <option value="done">Done</option>
                            </select>
                        </div>

                        <div>
                            <label className="block text-xs font-semibold text-slate-700 mb-1">Priority</label>
                            <select
                                value={formData.priority}
                                onChange={(e) => setFormData({ ...formData, priority: e.target.value })}
                                className="w-full px-3 py-2 text-sm bg-white border border-slate-200 rounded-lg font-medium focus:outline-none focus:ring-2 focus:ring-purple-500"
                            >
                                <option value="low">Low</option>
                                <option value="medium">Medium</option>
                                <option value="high">High</option>
                            </select>
                        </div>
                    </div>

                    <div>
                        <label className="block text-xs font-semibold text-slate-700 mb-1">Due Date</label>
                        <input
                            type="date"
                            value={formData.dueDate}
                            onChange={(e) => setFormData({ ...formData, dueDate: e.target.value })}
                            className="w-full px-3.5 py-2 text-xs bg-slate-50 border border-slate-200 rounded-lg text-slate-700 font-medium focus:outline-none focus:ring-2 focus:ring-purple-500/20"
                        />
                    </div>

                    <div>
                        <label className="block text-xs font-semibold text-slate-700 mb-1">Assignee</label>
                        <select
                            value={formData.assignee}
                            onChange={(e) => setFormData({ ...formData, assignee: e.target.value })}
                            className="w-full px-3 py-2 text-sm bg-white border border-slate-200 rounded-lg font-medium focus:outline-none focus:ring-2 focus:ring-purple-500"
                        >
                            <option value="">Unassigned</option>
                            {members.map((person) => (
                                <option key={person._id} value={person._id}>
                                    {person.name}
                                </option>
                            ))}
                        </select>
                    </div>

                    {/* Action Buttons */}
                    <div className="flex justify-end gap-2 pt-3 border-t border-slate-100">
                        <button
                            type="button"
                            onClick={onClose}
                            disabled={submitting}
                            className="px-4 py-2 text-xs font-semibold text-slate-600 bg-slate-100 hover:bg-slate-200 rounded-lg transition-colors disabled:opacity-50"
                        >
                            Cancel
                        </button>
                        <button
                            type="submit"
                            disabled={submitting}
                            className="px-4 py-2 text-xs font-semibold text-white bg-purple-600 hover:bg-purple-700 rounded-lg shadow-sm transition-colors disabled:opacity-70"
                        >
                            {submitting
                                ? (isEditing ? 'Saving...' : 'Creating...')
                                : (isEditing ? 'Save changes' : 'Create Ticket')}
                        </button>
                    </div>
                </form>
            </div>
        </div>
    );
};