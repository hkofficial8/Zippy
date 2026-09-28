// src/components/modals/ProjectModal.jsx
import { useState, useEffect } from 'react';
import { fetchWithAuth } from '../../services/api.js';
import { notify } from '../../notify.js';
import { useAuth } from '../../context/AuthContext.jsx';
import { MemberPicker } from './MemberPicker.jsx';

export const ProjectModal = ({ isOpen, onClose, onProjectCreated }) => {
    const { user } = useAuth();
    const [name, setName] = useState('');
    const [description, setDescription] = useState('');
    const [users, setUsers] = useState([]);
    const [selectedIds, setSelectedIds] = useState([]);
    const [loading, setLoading] = useState(false);

    // Purpose: load every registered user when the create dialog opens.
    // Data source: GET /api/users.
    // Downstream: MemberPicker renders one checkbox per person.
    useEffect(() => {
        if (!isOpen) return;

        setSelectedIds([]);
        const controller = new AbortController();

        const loadUsers = async () => {
            try {
                const data = await fetchWithAuth('/users', { signal: controller.signal });
                setUsers(data);
            } catch (err) {
                if (err.name === 'AbortError') return;
                notify.error('Could not load users.');
            }
        };

        loadUsers();
        return () => controller.abort();
    }, [isOpen]);

    if (!isOpen) return null;

    // Purpose: check or uncheck one extra member. The owner cannot be removed.
    // Data source: the checkbox click, compared with the logged-in user id.
    // Downstream: selectedIds is sent as memberIds on POST /projects.
    const toggleMember = (userId) => {
        if (String(userId) === String(user?._id)) return;

        setSelectedIds((prev) => {
            if (prev.includes(userId)) {
                return prev.filter((id) => id !== userId);
            }
            return [...prev, userId];
        });
    };

    const handleSubmit = async (e) => {
        e.preventDefault();
        if (!name.trim()) return;

        setLoading(true);
        try {
            const newProject = await fetchWithAuth('/projects', {
                method: 'POST',
                body: JSON.stringify({
                    name,
                    description,
                    memberIds: selectedIds,
                }),
            });

            notify.success('Project created');
            onProjectCreated(newProject);
            setName('');
            setDescription('');
            setSelectedIds([]);
            onClose();
        } catch (err) {
            notify.error(err.message || 'Could not create project.');
        } finally {
            setLoading(false);
        }
    };

    return (
        <div className="fixed inset-0 bg-slate-900/40 backdrop-blur-sm z-50 flex items-center justify-center p-4">
            <div className="bg-white border border-slate-100 rounded-2xl max-w-md w-full p-6 shadow-xl transition-all">
                <div className="flex justify-between items-center mb-5 pb-3 border-b border-slate-100">
                    <div>
                        <h3 className="text-lg font-bold text-slate-800">New Project Workspace</h3>
                        <p className="text-xs text-slate-400">Organize your team's tickets into a workspace</p>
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
                        <label className="block text-xs font-semibold text-slate-700 mb-1">Workspace Overview</label>
                        <textarea
                            rows="3"
                            value={description}
                            onChange={(e) => setDescription(e.target.value)}
                            placeholder="Primary objective for this project..."
                            className="w-full px-3.5 py-2 text-xs bg-slate-50 border border-slate-200 rounded-lg text-slate-800 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-purple-500/20 focus:border-purple-500 transition-all font-medium resize-none"
                        />
                    </div>

                    <div>
                        <label className="block text-xs font-semibold text-slate-700 mb-1">Members</label>
                        <MemberPicker
                            users={users}
                            ownerId={user?._id}
                            selectedIds={selectedIds}
                            onToggle={toggleMember}
                            disabled={loading}
                        />
                    </div>

                    <div className="flex justify-end gap-2 pt-3 border-t border-slate-100">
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
                            {loading ? 'Creating...' : 'Create Project'}
                        </button>
                    </div>
                </form>
            </div>
        </div>
    );
};
