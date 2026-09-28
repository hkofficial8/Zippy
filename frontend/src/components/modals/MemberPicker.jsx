// Purpose: checkbox list of registered users. The owner stays checked.
// Data source: users from GET /api/users. selectedIds is local modal state.
// Downstream: the parent modal sends the checked ids with create or the members update.
export const MemberPicker = ({ users, ownerId, selectedIds, onToggle, disabled }) => {
    if (!users || users.length === 0) {
        return (
            <p className="text-xs text-slate-400">No registered users to show yet.</p>
        );
    }

    return (
        <div className="max-h-40 overflow-y-auto rounded-lg border border-slate-200 bg-slate-50">
            {users.map((person) => {
                const id = String(person._id);
                const isOwner = id === String(ownerId);
                const checked = isOwner || selectedIds.includes(id);

                return (
                    <label
                        key={id}
                        className="flex items-center gap-2 px-3 py-2 text-xs text-slate-700 border-b border-slate-100 last:border-b-0"
                    >
                        <input
                            type="checkbox"
                            checked={checked}
                            disabled={disabled || isOwner}
                            onChange={() => onToggle(id)}
                        />
                        <span className="font-medium text-slate-800">{person.name}</span>
                        <span className="text-slate-400 truncate">{person.email}</span>
                        {isOwner && (
                            <span className="ml-auto text-[10px] font-semibold uppercase tracking-wide text-purple-600">
                                Owner
                            </span>
                        )}
                    </label>
                );
            })}
        </div>
    );
};
