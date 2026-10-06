import { useState, useEffect } from 'react';
import { fetchWithAuth } from '../../services/api.js';
import { notify } from '../../notify.js';
import { PROJECT_COLORS } from '../../utils/projectColors.js';

export const ProjectModal = ({
    isOpen,
    onClose,
    onProjectCreated,
    editingProject = null,
    onProjectUpdated,
    onProjectDeleted,
}) => {
    const [name, setName] = useState('');
    const [description, setDescription] = useState('');
    const [color, setColor] = useState('slate');
    const [loading, setLoading] = useState(false);
    const isEditing = Boolean(editingProject);

    // Purpose: prefill the title and description when the owner opens Edit.
    // Data source: editingProject from the open board.
    // Downstream: the inputs. Members are not edited in this form.
    useEffect(() => {
        if (!isOpen) return;

        if (editingProject) {
            setName(editingProject.name || '');
            setDescription(editingProject.description || '');
            setColor(editingProject.color || 'slate');
        } else {
            setName('');
            setDescription('');
            setColor('slate');
        }
    }, [isOpen, editingProject]);

    if (!isOpen) return null;

    const handleSubmit = async (e) => {
        e.preventDefault();
        if (!name.trim()) return;

        setLoading(true);
        try {
            if (isEditing) {
                // Purpose: save the title and description for the open project.
                // Data source: this form. PUT /projects/:id does not change members.
                // Downstream: onProjectUpdated replaces that project in the sidebar and board.
                const updatedProject = await fetchWithAuth(`/projects/${editingProject._id}`, {
                    method: 'PUT',
                    body: JSON.stringify({
                        name: name.trim(),
                        description,
                        color,
                    }),
                });

                notify.success('Project updated');
                onProjectUpdated?.(updatedProject);
                onClose();
                return;
            }

            // Purpose: create a project. The API sets the caller as the only owner.
            // Data source: this form. No member list is sent.
            // Downstream: onProjectCreated appends the project and opens its board.
            const newProject = await fetchWithAuth('/projects', {
                method: 'POST',
                body: JSON.stringify({
                    name,
                    description,
                    color,
                }),
            });

            notify.success('Project created');
            onProjectCreated(newProject);
            setName('');
            setDescription('');
            setColor('slate');
            onClose();
        } catch (err) {
            notify.error(err.message || (isEditing ? 'Could not update project.' : 'Could not create project.'));
        } finally {
            setLoading(false);
        }
    };

    // Purpose: delete this project and its tasks after the owner confirms.
    // Data source: editingProject._id. DELETE /projects/:id.
    // Downstream: onProjectDeleted removes it from the sidebar and leaves the board.
    const handleDelete = async () => {
        if (!editingProject) return;
        const confirmed = window.confirm(`Delete "${editingProject.name}"? Its tasks will be deleted too.`);
        if (!confirmed) return;

        setLoading(true);
        try {
            await fetchWithAuth(`/projects/${editingProject._id}`, { method: 'DELETE' });
            notify.success('Project deleted');
            onProjectDeleted?.(editingProject._id);
        } catch (err) {
            notify.error(err.message || 'Could not delete project.');
        } finally {
            setLoading(false);
        }
    };

    return (
        <div className="fixed inset-0 bg-slate-900/40 backdrop-blur-sm z-50 flex items-center justify-center p-4">
            <div className="bg-white border border-slate-100 rounded-2xl max-w-md w-full p-6 shadow-xl transition-all">
                <div className="flex justify-between items-center mb-5 pb-3 border-b border-slate-100">
                    <div>
                        <h3 className="text-lg font-bold text-slate-800">
                            {isEditing ? 'Edit Project' : 'New Project Workspace'}
                        </h3>
                        <p className="text-xs text-slate-400">
                            {isEditing ? 'Update the title, description, or color' : 'Organize your team\'s tickets into a workspace'}
                        </p>
                    </div>
                    <button
                        type="button"
                        onClick={onClose}
                        disabled={loading}
                        className="text-slate-400 hover:text-slate-600 font-bold text-sm w-7 h-7 rounded-full hover:bg-slate-100 flex items-center justify-center transition-colors disabled:opacity-50"
                    >
                        ✕
                    </button>
                </div>

                <form onSubmit={handleSubmit} className="space-y-4">
                    <div>
                        <label className="block text-xs font-semibold text-slate-700 mb-1">Project Title *</label>
                        <input
                            type="text"
                            required
                            value={name}
                            onChange={(e) => setName(e.target.value)}
                            placeholder="e.g. Design System & UI/UX"
                            className="w-full px-3.5 py-2 text-xs bg-slate-50 border border-slate-200 rounded-lg text-slate-800 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-purple-500/20 focus:border-purple-500 transition-all font-medium"
                        />
                    </div>

                    <div>
                        <span className="block text-xs font-semibold text-slate-700 mb-2">Color</span>
                        <div className="flex flex-wrap gap-2" role="radiogroup" aria-label="Project color">
                            {PROJECT_COLORS.map((option) => {
                                const selected = color === option.id;
                                return (
                                    <button
                                        key={option.id}
                                        type="button"
                                        role="radio"
                                        aria-checked={selected}
                                        aria-label={option.label}
                                        title={option.label}
                                        onClick={() => setColor(option.id)}
                                        className={`w-6 h-6 rounded-full ${option.swatch} ${
                                            selected
                                                ? 'ring-2 ring-offset-2 ring-slate-400'
                                                : 'hover:scale-110'
                                        } transition-transform`}
                                    />
                                );
                            })}
                        </div>
                    </div>

                    <div>
                        <label className="block text-xs font-semibold text-slate-700 mb-1">Workspace Overview</label>
                        <textarea
                            rows="3"
                            value={description}
                            onChange={(e) => setDescription(e.target.value)}
                            placeholder="Primary objective for this project..."
                            className="w-full px-3.5 py-2 text-xs bg-slate-50 border border-slate-200 rounded-lg text-slate-800 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-purple-500/20 focus:border-purple-500 transition-all font-medium resize-none"
                        />
                    </div>

                    <div className="flex justify-between gap-2 pt-3 border-t border-slate-100">
                        {isEditing ? (
                            <button
                                type="button"
                                onClick={handleDelete}
                                disabled={loading}
                                className="px-4 py-2 text-xs font-semibold text-red-600 bg-red-50 hover:bg-red-100 rounded-lg transition-colors disabled:opacity-50"
                            >
                                Delete
                            </button>
                        ) : (
                            <span />
                        )}
                        <div className="flex gap-2">
                            <button
                                type="button"
                                onClick={onClose}
                                disabled={loading}
                                className="px-4 py-2 text-xs font-semibold text-slate-600 bg-slate-100 hover:bg-slate-200 rounded-lg transition-colors disabled:opacity-50"
                            >
                                Cancel
                            </button>
                            <button
                                type="submit"
                                disabled={loading}
                                className="px-4 py-2 text-xs font-semibold text-white bg-purple-600 hover:bg-purple-700 rounded-lg shadow-sm transition-colors disabled:opacity-70"
                            >
                                {loading
                                    ? (isEditing ? 'Saving...' : 'Creating...')
                                    : (isEditing ? 'Save changes' : 'Create Project')}
                            </button>
                        </div>
                    </div>
                </form>
            </div>
        </div>
    );
};
