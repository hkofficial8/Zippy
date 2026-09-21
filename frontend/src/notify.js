import toast from 'react-hot-toast';
import { createElement } from 'react';

// Matches the delayed-DELETE grace period in Board so the toast and the API call share one clock.
export const UNDO_DURATION_MS = 4000;

export const notify = {
    success: (message) => toast.success(message),
    error: (message) => toast.error(message || 'Something went wrong. Please try again.'),
    dismiss: (id) => toast.dismiss(id),

    // Custom toast so Board does not paste toast JSX. Undo must run before dismiss
    // so the pending timeout can be cleared while the Map entry still exists.
    undo: ({ message, onUndo, duration = UNDO_DURATION_MS }) => {
        return toast(
            (t) =>
                createElement(
                    'div',
                    { className: 'flex items-center gap-3' },
                    createElement(
                        'span',
                        { className: 'text-sm font-medium text-slate-800' },
                        message
                    ),
                    createElement(
                        'button',
                        {
                            type: 'button',
                            className: 'text-sm font-semibold text-purple-600 hover:text-purple-800',
                            onClick: () => {
                                onUndo();
                                toast.dismiss(t.id);
                            },
                        },
                        'Undo'
                    )
                ),
            { duration }
        );
    },
};
