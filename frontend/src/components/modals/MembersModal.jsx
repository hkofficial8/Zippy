import { useState } from 'react';
import { fetchWithAuth } from '../../services/api.js';
import { notify } from '../../notify.js';
import { useAuth } from '../../context/AuthContext.jsx';
import { roleOnProject } from '../../utils/projectRole.js';

// Purpose: list who is on this project, and let the owner add, remove, or transfer ownership.
// Data source: project.members from GET /projects. Mutations return the populated project.
// Downstream: onProjectUpdated replaces that project so the assignee list stays in sync.
export const MembersModal = ({ isOpen, onClose, project, onProjectUpdated }) => {
    const { user } = useAuth();
    const [email, setEmail] = useState('');
    const [busy, setBusy] = useState(false);
    const isOwner = roleOnProject(project, user?._id) === 'owner';

    if (!isOpen || !project) return null;

    // Purpose: add a registered user by email. They join as a member, not an owner.
    // Data source: the email field. POST /projects/:id/members looks the user up.
    // Downstream: onProjectUpdated stores the project the API returns.
    const handleAdd = async (e) => {
        e.preventDefault();
        const trimmed = email.trim();
        if (!trimmed) return;

        setBusy(true);
        try {
            const updated = await fetchWithAuth(`/projects/${project._id}/members`, {
                method: 'POST',
                body: JSON.stringify({ email: trimmed }),
            });
            notify.success('Member added');
            setEmail('');
            onProjectUpdated?.(updated);
        } catch (err) {
            notify.error(err.message || 'Could not add member.');
        } finally {
            setBusy(false);
        }
    };

    // Purpose: take one non-owner off the project.
    // Data source: that row's user id. DELETE /projects/:id/members/:userId.
    // Downstream: the API also clears their assignments on this project.
    const handleRemove = async (userId) => {
        setBusy(true);
        try {
            const updated = await fetchWithAuth(`/projects/${project._id}/members/${userId}`, {
                method: 'DELETE',
            });
            notify.success('Member removed');
            onProjectUpdated?.(updated);
        } catch (err) {
            notify.error(err.message || 'Could not remove member.');
        } finally {
            setBusy(false);
        }
    };

    // Purpose: make this member the only owner. The current owner becomes a member.
    // Data source: that row's user id. PATCH /projects/:id/members/:userId with role owner.
    // Downstream: this modal hides Add, Remove, and Make owner once the response lands.
    const handleMakeOwner = async (userId, name) => {
        const confirmed = window.confirm(`Make ${name} the owner? You will become a member.`);
        if (!confirmed) return;

        setBusy(true);
        try {
            const updated = await fetchWithAuth(`/projects/${project._id}/members/${userId}`, {
                method: 'PATCH',
                body: JSON.stringify({ role: 'owner' }),
            });
            notify.success('Ownership transferred');
            onProjectUpdated?.(updated);
        } catch (err) {
            notify.error(err.message || 'Could not change role.');
        } finally {
            setBusy(false);
        }
    };

    return (
        <div className="fixed inset-0 bg-slate-900/40 backdrop-blur-sm z-50 flex items-center justify-center p-4">
            <div className="bg-white border border-slate-100 rounded-2xl max-w-md w-full p-6 shadow-xl">
                <div className="flex justify-between items-center mb-5 pb-3 border-b border-slate-100">
                    <div>
                        <h3 className="text-lg font-bold text-slate-800">Members</h3>
                        <p className="text-xs text-slate-400">
                            {isOwner ? 'Add someone by the email they registered with' : 'People on this project'}
                        </p>
                    </div>
                    <button
                        type="button"
                        onClick={onClose}
                        disabled={busy}
                        className="text-slate-400 hover:text-slate-600 font-bold text-sm w-7 h-7 rounded-full hover:bg-slate-100 flex items-center justify-center transition-colors disabled:opacity-50"
                    >
                        ✕
                    </button>
                </div>

                {isOwner && (
                    <form onSubmit={handleAdd} className="flex gap-2 mb-4">
                        <input
                            type="email"
                            required
                            value={email}
                            onChange={(e) => setEmail(e.target.value)}
                            placeholder="name@email.com"
                            disabled={busy}
                            className="flex-1 px-3.5 py-2 text-xs bg-slate-50 border border-slate-200 rounded-lg text-slate-800 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-purple-500/20 focus:border-purple-500 transition-all font-medium"
                        />
                        <button
                            type="submit"
                            disabled={busy}
                            className="px-3 py-2 text-xs font-semibold text-white bg-purple-600 hover:bg-purple-700 rounded-lg disabled:opacity-70"
                        >
                            Add
                        </button>
                    </form>
                )}

                <div className="max-h-64 overflow-y-auto rounded-lg border border-slate-200">
                    {(project.members || []).map((member) => {
                        const person = member.user;
                        const userId = String(person?._id || person || '');
                        const name = person?.name || 'Unknown';
                        const isRowOwner = member.role === 'owner';

                        return (
                            <div
                                key={userId}
                                className="flex items-center gap-2 px-3 py-2 border-b border-slate-100 last:border-b-0"
                            >
                                <div className="min-w-0 flex-1">
                                    <p className="text-xs font-medium text-slate-800 truncate">{name}</p>
                                    <p className="text-[11px] text-slate-400 truncate">{person?.email || ''}</p>
                                </div>
                                <span className="text-[10px] font-semibold uppercase tracking-wide text-purple-600">
                                    {isRowOwner ? 'Owner' : 'Member'}
                                </span>
                                {isOwner && !isRowOwner && (
                                    <div className="flex items-center gap-1 shrink-0">
                                        <button
                                            type="button"
                                            disabled={busy}
                                            onClick={() => handleMakeOwner(userId, name)}
                                            className="px-2 py-1 text-[11px] font-semibold text-slate-600 bg-slate-100 hover:bg-slate-200 rounded-md disabled:opacity-50"
                                        >
                                            Make owner
                                        </button>
                                        <button
                                            type="button"
                                            disabled={busy}
                                            onClick={() => handleRemove(userId)}
                                            className="px-2 py-1 text-[11px] font-semibold text-red-600 bg-red-50 hover:bg-red-100 rounded-md disabled:opacity-50"
                                        >
                                            Remove
                                        </button>
                                    </div>
                                )}
                            </div>
                        );
                    })}
                </div>
            </div>
        </div>
    );
};
