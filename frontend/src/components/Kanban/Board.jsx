// src/components/kanban/Board.jsx
import { useState, useEffect, useMemo, useRef } from 'react';
import { RiFolder3Line, RiArrowDownSLine } from 'react-icons/ri';
import { DragDropProvider, DragOverlay } from '@dnd-kit/react';
import { PointerSensor, PointerActivationConstraints } from '@dnd-kit/dom';
import { Column } from './Column.jsx';
import { TaskCard } from './TaskCard.jsx';
import { BoardSkeleton, LoadError } from './BoardSkeleton.jsx';
import { fetchWithAuth } from '../../services/api.js';
import { notify, UNDO_DURATION_MS } from '../../notify.js';
import { useAuth } from '../../context/AuthContext.jsx';

const VALID_STATUSES = ['todo', 'in-progress', 'done'];

// Task.project may be an ObjectId string or a populated { _id } object.
const taskProjectId = (task) => task?.project?._id || task?.project || null;

const PRIORITY_OPTIONS = [
    { value: 'All',    label: 'All Priorities',   dot: 'bg-slate-400' },
    { value: 'high',   label: 'High Priority',     dot: 'bg-red-500' },
    { value: 'medium', label: 'Medium Priority',   dot: 'bg-amber-500' },
    { value: 'low',    label: 'Low Priority',      dot: 'bg-blue-400' },
];

const FilterDropdown = ({ value, options, onChange }) => {
    const [open, setOpen] = useState(false);
    const ref = useRef(null);
    const current = options.find((o) => o.value === value) || options[0];

    useEffect(() => {
        const handler = (e) => { if (ref.current && !ref.current.contains(e.target)) setOpen(false); };
        document.addEventListener('mousedown', handler);
        return () => document.removeEventListener('mousedown', handler);
    }, []);

    return (
        <div className="relative" ref={ref}>
            <button
                onClick={() => setOpen(!open)}
                className="flex items-center gap-2 px-3 py-1.5 bg-white border border-slate-200 rounded-md text-xs font-medium text-slate-700 hover:border-slate-300 hover:bg-slate-50 transition-colors cursor-pointer"
            >
                <span className={`w-2 h-2 rounded-full ${current.dot}`} />
                {current.label}
                <RiArrowDownSLine size={13} className="text-slate-400" />
            </button>

            {open && (
                <div
                    className="absolute right-0 top-9 z-50 bg-white border border-slate-200 rounded-lg overflow-hidden min-w-[148px]"
                    style={{ boxShadow: '0 4px 16px rgba(0,0,0,0.10)' }}
                >
                    {options.map((opt) => (
                        <button
                            key={opt.value}
                            onClick={() => { onChange(opt.value); setOpen(false); }}
                            className={`w-full text-left px-3 py-2 text-xs transition-colors flex items-center gap-2
                                ${ value === opt.value
                                    ? 'bg-slate-50 text-slate-900 font-semibold'
                                    : 'font-medium text-slate-600 hover:bg-slate-50 hover:text-slate-900'
                                }`}
                        >
                            <span className={`w-2 h-2 rounded-full flex-shrink-0 ${opt.dot}`} />
                            {opt.label}
                        </button>
                    ))}
                </div>
            )}
        </div>
    );
};

export const Board = ({
    activeProject,
    projectsLoading = false,
    searchQuery,
    onOpenTaskModal,
    createdTask,
    onCreatedTaskConsumed,
    updatedTask,
    onUpdatedTaskConsumed,
    onEditTask,
    onOpenEditProject,
}) => {
    const { user } = useAuth();
    const [tasks, setTasks] = useState([]);
    const [loading, setLoading] = useState(true);
    const [loadError, setLoadError] = useState(false);
    const [retryKey, setRetryKey] = useState(0);
    const [priorityFilter, setPriorityFilter] = useState('All');

    // Delayed DELETE entries: taskId -> { task, timeoutId, toastId }.
    // Undo cancels the timeout so the API never runs; flush fires DELETE immediately.
    const pendingDeletesRef = useRef(new Map());
    const activeProjectIdRef = useRef(activeProject?._id);
    // Survives an in-flight GET that started before POST returned, so setTasks(data)
    // cannot wipe a card the user just created.
    const pendingCreatedRef = useRef(null);

    useEffect(() => {
        activeProjectIdRef.current = activeProject?._id;
    }, [activeProject?._id]);

    // Purpose: drop an assignee locally when that person is removed from the project.
    // Data source: activeProject.members after PUT /projects/:id/members.
    // Downstream: the card re-renders as Unassigned without waiting for another task GET.
    useEffect(() => {
        if (!activeProject) return;

        const allowed = new Set();
        const ownerId = String(activeProject.owner?._id || activeProject.owner || '');
        if (ownerId) allowed.add(ownerId);
        for (const member of activeProject.members || []) {
            allowed.add(String(member._id || member));
        }

        setTasks((prev) => {
            let changed = false;
            const next = prev.map((task) => {
                const assigneeId = task.assignee?._id || task.assignee;
                if (!assigneeId) return task;
                if (allowed.has(String(assigneeId))) return task;
                changed = true;
                return { ...task, assignee: null };
            });
            return changed ? next : prev;
        });
    }, [activeProject]);

    useEffect(() => {
        if (!activeProject?._id) {
            setTasks([]);
            setLoading(false);
            return;
        }

        const projectId = activeProject._id;
        // Drop leftover cards immediately so Project B never paints Project A's list
        // while the new GET is in flight.
        setTasks([]);
        setLoading(true);
        setLoadError(false);

        const controller = new AbortController();

        const loadTasks = async () => {
            try {
                const data = await fetchWithAuth(`/tasks/${projectId}`, {
                    signal: controller.signal,
                });
                if (controller.signal.aborted) return;

                setTasks(() => {
                    const pending = pendingCreatedRef.current;
                    const pendingBelongsHere =
                        pending &&
                        String(taskProjectId(pending)) === String(projectId) &&
                        !data.some((t) => t._id === pending._id);
                    return pendingBelongsHere ? [pending, ...data] : data;
                });
            } catch (err) {
                // Switching projects aborts the previous GET. That is not a user-facing failure.
                if (err.name === 'AbortError') return;
                setLoadError(true);
                notify.error('Could not load board data.');
            } finally {
                if (!controller.signal.aborted) setLoading(false);
            }
        };

        loadTasks();
        return () => controller.abort();
    }, [activeProject?._id, retryKey]);

    useEffect(() => {
        if (!createdTask) return;

        const createdProjectId = taskProjectId(createdTask);
        // A leftover createdTask from Project A must not be inserted into Project B.
        if (
            activeProject?._id &&
            createdProjectId &&
            String(createdProjectId) !== String(activeProject._id)
        ) {
            onCreatedTaskConsumed?.();
            return;
        }

        pendingCreatedRef.current = createdTask;
        setTasks((prev) => {
            if (prev.some((t) => t._id === createdTask._id)) return prev;
            return [createdTask, ...prev];
        });
        onCreatedTaskConsumed?.();
    }, [createdTask, activeProject?._id, onCreatedTaskConsumed]);

    useEffect(() => {
        if (!updatedTask) return;

        const updatedProjectId = taskProjectId(updatedTask);
        // An update saved for another project must not rewrite this board's cards.
        if (
            activeProject?._id &&
            updatedProjectId &&
            String(updatedProjectId) !== String(activeProject._id)
        ) {
            onUpdatedTaskConsumed?.();
            return;
        }

        // Keep the create-race copy in sync so a late GET cannot restore pre-edit fields.
        if (pendingCreatedRef.current?._id === updatedTask._id) {
            pendingCreatedRef.current = updatedTask;
        }

        // Purpose: swap one card after PUT, without refetching the whole column.
        // Data source: the task document returned by PUT /api/tasks/:id.
        // Downstream: Column filters by status, so a status change moves the card.
        setTasks((prev) =>
            prev.map((task) => (task._id === updatedTask._id ? updatedTask : task))
        );
        onUpdatedTaskConsumed?.();
    }, [updatedTask, activeProject?._id, onUpdatedTaskConsumed]);

    // If the user switches project (or leaves the board) during the 4s grace period,
    // DELETE must still fire so a later GET of the old project does not resurrect the card.
    useEffect(() => {
        return () => {
            const pendingEntries = [...pendingDeletesRef.current.entries()];
            pendingDeletesRef.current.clear();

            pendingEntries.forEach(([taskId, pending]) => {
                clearTimeout(pending.timeoutId);
                if (pending.toastId) notify.dismiss(pending.toastId);

                fetchWithAuth(`/tasks/${taskId}`, { method: 'DELETE' }).catch(() => {
                    notify.error('Could not delete ticket.');
                });
            });
        };
    }, [activeProject?._id]);

    const commitDelete = async (taskId) => {
        const pending = pendingDeletesRef.current.get(taskId);
        if (!pending) return;

        pendingDeletesRef.current.delete(taskId);
        if (pending.toastId) notify.dismiss(pending.toastId);

        try {
            await fetchWithAuth(`/tasks/${taskId}`, { method: 'DELETE' });
        } catch (err) {
            // Grace period already ended (timeout or flush). Server/network failure must
            // surface as an error toast — the card looked deleted but the API rejected it.
            notify.error('Could not delete ticket.');

            const taskProjectId = pending.task.project?._id || pending.task.project;
            const currentProjectId = activeProjectIdRef.current;
            const stillOnSameProject =
                !taskProjectId ||
                !currentProjectId ||
                String(taskProjectId) === String(currentProjectId);

            if (stillOnSameProject) {
                setTasks((prev) => {
                    if (prev.some((t) => t._id === taskId)) return prev;
                    return [...prev, pending.task];
                });
            }
        }
    };

    const handleStatusChange = async (taskId, newStatus) => {
        const snapshot = tasks;
        setTasks((prevTasks) =>
            prevTasks.map((t) => (t._id === taskId ? { ...t, status: newStatus } : t))
        );

        try {
            await fetchWithAuth(`/tasks/${taskId}`, {
                method: 'PUT',
                body: JSON.stringify({ status: newStatus }),
            });
        } catch (err) {
            setTasks(snapshot);
            notify.error('Could not update ticket status.');
        }
    };

    const handleDeleteTask = (taskId) => {
        const task =
            tasks.find((t) => t._id === taskId) ||
            (createdTask?._id === taskId ? createdTask : null);
        if (!task) return;

        setTasks((prev) => prev.filter((t) => t._id !== taskId));

        const timeoutId = setTimeout(() => {
            commitDelete(taskId);
        }, UNDO_DURATION_MS);

        const toastId = notify.undo({
            message: 'Ticket deleted',
            duration: UNDO_DURATION_MS,
            onUndo: () => {
                const pending = pendingDeletesRef.current.get(taskId);
                if (!pending) return;
                clearTimeout(pending.timeoutId);
                pendingDeletesRef.current.delete(taskId);
                setTasks((prev) => {
                    if (prev.some((t) => t._id === taskId)) return prev;
                    return [...prev, task];
                });
            },
        });

        pendingDeletesRef.current.set(taskId, { task, timeoutId, toastId });
    };

    // Purpose: hand the clicked card to Dashboard so TaskModal can prefill it.
    // Data source: the task object from TaskCard (same object held in `tasks`).
    // Downstream: Dashboard sets editingTask and opens the modal.
    const handleEdit = (task) => {
        if (!task?._id) return;
        onEditTask?.(task);
    };

    const handleDragEnd = (event) => {
        if (event.canceled) return;

        const { source, target } = event.operation;
        if (!source || !target) return;

        const taskId = String(source.id);
        const newStatus = String(target.id);
        if (!VALID_STATUSES.includes(newStatus)) return;

        const fromStatus = source.data?.status ?? tasks.find((t) => t._id === taskId)?.status;
        if (fromStatus === newStatus) return;

        handleStatusChange(taskId, newStatus);
    };

    const dndSensors = (defaults) => [
        ...defaults.filter((sensor) => sensor !== PointerSensor),
        PointerSensor.configure({
            activationConstraints(event) {
                if (event.pointerType === 'touch') {
                    return [
                        new PointerActivationConstraints.Delay({ value: 250, tolerance: 5 }),
                    ];
                }
                return [
                    new PointerActivationConstraints.Distance({ value: 8 }),
                ];
            },
        }),
    ];

    const tasksWithCreated = useMemo(() => {
        const scoped = tasks.filter((task) => {
            const projectId = taskProjectId(task);
            return !projectId || String(projectId) === String(activeProject?._id);
        });

        if (!createdTask) return scoped;

        const createdBelongsHere =
            !taskProjectId(createdTask) ||
            String(taskProjectId(createdTask)) === String(activeProject?._id);

        if (!createdBelongsHere) return scoped;
        if (scoped.some((t) => t._id === createdTask._id)) return scoped;
        return [createdTask, ...scoped];
    }, [tasks, createdTask, activeProject?._id]);

    const filteredTasks = useMemo(() => {
        return tasksWithCreated.filter((task) => {
            const matchesSearch =
                task.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
                task.description?.toLowerCase().includes(searchQuery.toLowerCase());

            const matchesPriority =
                priorityFilter === 'All' || task.priority === priorityFilter;

            return matchesSearch && matchesPriority;
        });
    }, [tasksWithCreated, searchQuery, priorityFilter]);

    if (projectsLoading) {
        return (
            <div className="h-full min-h-0 flex flex-col">
                <BoardSkeleton />
            </div>
        );
    }

    if (!activeProject) {
        return (
            <div className="h-full flex items-center justify-center text-slate-400 font-medium text-sm">
                Select or create a project workspace to get started.
            </div>
        );
    }

    const ownerId = activeProject.owner?._id || activeProject.owner;
    const isOwner = Boolean(user?._id) && String(ownerId) === String(user._id);

    const renderBoardBody = () => {
        if (loading) return <BoardSkeleton />;
        if (loadError) {
            return (
                <LoadError
                    message="Could not load board data."
                    onRetry={() => setRetryKey((key) => key + 1)}
                />
            );
        }

        return (
            <DragDropProvider sensors={dndSensors} onDragEnd={handleDragEnd}>
                <div className="flex-1 min-h-0 flex gap-4 overflow-x-auto items-stretch">
                    <Column
                        title="Todo"
                        status="todo"
                        tasks={filteredTasks}
                        onStatusChange={handleStatusChange}
                        onDeleteTask={handleDeleteTask}
                        onEditTask={handleEdit}
                        onQuickAdd={(s) => onOpenTaskModal(s)}
                    />
                    <Column
                        title="In Progress"
                        status="in-progress"
                        tasks={filteredTasks}
                        onStatusChange={handleStatusChange}
                        onDeleteTask={handleDeleteTask}
                        onEditTask={handleEdit}
                        onQuickAdd={(s) => onOpenTaskModal(s)}
                    />
                    <Column
                        title="Done"
                        status="done"
                        tasks={filteredTasks}
                        onStatusChange={handleStatusChange}
                        onDeleteTask={handleDeleteTask}
                        onEditTask={handleEdit}
                        onQuickAdd={(s) => onOpenTaskModal(s)}
                    />
                </div>

                <DragOverlay>
                    {(source) => {
                        const overlayTask = tasksWithCreated.find((t) => t._id === source.id);
                        if (!overlayTask) return null;
                        return <TaskCard task={overlayTask} isOverlay />;
                    }}
                </DragOverlay>
            </DragDropProvider>
        );
    };

    return (
        <div className="h-full min-h-0 flex flex-col">
            <div className="flex items-center justify-between mb-5 shrink-0">
                <div className="flex items-center gap-2.5">
                    {/* Same slate as the title so the icon does not read as a leftover link */}
                    <RiFolder3Line size={20} className="text-slate-800 shrink-0" />
                    <h2 className="text-xl font-semibold text-slate-800 tracking-tight leading-none">
                        {activeProject.name}
                    </h2>
                </div>
                <div className="flex items-center gap-2">
                    {isOwner && (
                        <button
                            type="button"
                            onClick={onOpenEditProject}
                            className="px-3 py-1.5 bg-white border border-slate-200 rounded-md text-xs font-medium text-slate-700 hover:border-slate-300 hover:bg-slate-50 transition-colors"
                        >
                            Edit
                        </button>
                    )}
                    <FilterDropdown
                        value={priorityFilter}
                        options={PRIORITY_OPTIONS}
                        onChange={setPriorityFilter}
                    />
                </div>
            </div>

            <div className="border-t border-slate-200/80 mb-5 shrink-0" />

            {renderBoardBody()}
        </div>
    );
};
