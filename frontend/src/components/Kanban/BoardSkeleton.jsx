// Three column shells so GET loading keeps the Kanban layout instead of collapsing into a spinner.

export const BoardSkeleton = () => {
    return (
        <div
            className="flex-1 min-h-0 flex gap-4 overflow-x-auto items-stretch"
            aria-busy="true"
            aria-live="polite"
        >
            {['Todo', 'In Progress', 'Done'].map((title) => (
                <div
                    key={title}
                    className="flex-1 min-w-[270px] max-w-[340px] flex flex-col rounded-lg border border-slate-200 bg-[#F5F5F5] p-3 animate-pulse"
                >
                    <div className="flex items-center gap-2 mb-3 px-1">
                        <div className="h-6 w-20 bg-slate-200 rounded-full" />
                        <div className="h-3 w-4 bg-slate-200 rounded" />
                    </div>
                    <div className="h-20 bg-slate-200/80 rounded-md mb-2" />
                    <div className="h-20 bg-slate-200/80 rounded-md" />
                </div>
            ))}
        </div>
    );
};

export const LoadError = ({ message, onRetry }) => {
    return (
        <div className="flex-1 flex flex-col items-center justify-center gap-3">
            <p className="text-sm font-medium text-slate-500">{message}</p>
            <button
                type="button"
                onClick={onRetry}
                className="px-4 py-2 text-xs font-semibold text-white bg-purple-600 hover:bg-purple-700 rounded-lg transition-colors"
            >
                Retry
            </button>
        </div>
    );
};
