import { useState, useEffect } from 'react';
import { fetchWithAuth } from '../../services/api.js';
import { notify } from '../../notify.js';
import { MemberPicker } from './MemberPicker.jsx';

// Purpose: let the owner add or remove members on the open project.
// Data source: GET /api/users for the checkboxes, current members from the project prop.
// Downstream: PUT /api/projects/:id/members, then Project replaces that project in state.
export const MembersModal = ({ isOpen, project, onClose, onProjectUpdated }) => {
    const [users, setUsers] = useState([]);
    const [selectedIds, setSelectedIds] = useState([]);
    const [loading, setLoading] = useState(false);

    const ownerId = project?.owner?._id || project?.owner || '';

    useEffect(() => {
        if (!isOpen || !project) return;

        const ids = [];
        for (const member of project.members || []) {
            const id = String(member._id || member);
            if (id !== String(ownerId)) {
                ids.push(id);
            }
        }
        setSelectedIds(ids);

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
    }, [isOpen, project, ownerId]);

    if (!isOpen || !project) return null;

    const toggleMember = (userId) => {
        if (String(userId) === String(ownerId)) return;

        setSelectedIds((prev) => {
            if (prev.includes(userId)) {
                return prev.filter((id) => id !== userId);
            }
            return [...prev, userId];
        });
    };

    const handleSubmit = async (e) => {
        e.preventDefault();
        setLoading(true);
        try {
            const updated = await fetchWithAuth(`/projects/${project._id}/members`, {
                method: 'PUT',
                body: JSON.stringify({ memberIds: selectedIds }),
            });

            notify.success('Members updated');
            onProjectUpdated(updated);
            onClose();
        } catch (err) {
            notify.error(err.message || 'Could not update members.');
        } finally {
            setLoading(false);
        }
    };

    return (
        <div className="fixed inset-0 bg-slate-900/40 backdrop-blur-sm z-50 flex items-center justify-center p-4">
            <div className="bg-white border border-slate-100 rounded-2xl max-w-md w-full p-6 shadow-xl transition-all">
                <div className="flex justify-between items-center mb-5 pb-3 border-b border-slate-100">
                    <div>
                        <h3 className="text-lg font-bold text-slate-800">Project members</h3>
                        <p className="text-xs text-slate-400">Add or remove people on {project.name}</p>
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
                    <MemberPicker
                        users={users}
                        ownerId={ownerId}
                        selectedIds={selectedIds}
                        onToggle={toggleMember}
                        disabled={loading}
                    />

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
                            {loading ? 'Saving...' : 'Save members'}
                        </button>
                    </div>
                </form>
            </div>
        </div>
    );
};
