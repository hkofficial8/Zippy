// src/components/kanban/Board.jsx
import { useState, useEffect, useMemo, useRef } from 'react';
import { RiFolder3Line, RiArrowDownSLine, RiAddLine } from 'react-icons/ri';
import { DragDropProvider, DragOverlay } from '@dnd-kit/react';
import { PointerSensor, PointerActivationConstraints } from '@dnd-kit/dom';
import { Column } from './Column.jsx';
import { TaskCard } from './TaskCard.jsx';
import { BoardSkeleton, LoadError } from './BoardSkeleton.jsx';
import { fetchWithAuth } from '../../services/api.js';
import { notify, UNDO_DURATION_MS } from '../../notify.js';
import { useAuth } from '../../context/AuthContext.jsx';
import { roleOnProject } from '../../utils/projectRole.js';
import { useProjectSocket } from '../../hooks/useProjectSocket.js';

const VALID_STATUSES = ['todo', 'in-progress', 'done'];

// Task.project may be an ObjectId string or a populated { _id } object.
const taskProjectId = (task) => task?.project?._id || task?.project || null;

// Empty string means "All" and is left off the query string.
const EMPTY_FILTERS = { priority: '', assignee: '' };

// Status is not checked here. The three columns are the status split.
const taskMatchesFilters = (task, filters) => {
    if (filters.priority && task.priority !== filters.priority) return false;
    if (!filters.assignee) return true;
    const assigneeId = task.assignee?._id || task.assignee;
    return String(assigneeId || '') === String(filters.assignee);
};

const PRIORITY_OPTIONS = [
    { value: '',       label: 'All Priorities',   dot: 'bg-slate-400' },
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
    onOpenMembers,
}) => {
    const { user } = useAuth();
    const [tasks, setTasks] = useState([]);
    const [loading, setLoading] = useState(true);
    const [loadError, setLoadError] = useState(false);
    const [retryKey, setRetryKey] = useState(0);
    const [filters, setFilters] = useState(EMPTY_FILTERS);

    // Delayed DELETE entries: taskId -> { task, timeoutId, toastId }.
    // Undo cancels the timeout so the API never runs; flush fires DELETE immediately.
    const pendingDeletesRef = useRef(new Map());
    const activeProjectIdRef = useRef(activeProject?._id);
    // null until the first GET for this mount. A later filter change keeps the current
    // cards up instead of clearing them for the skeleton.
    const loadedProjectIdRef = useRef(null);
    // Survives an in-flight GET that started before POST returned, so setTasks(data)
    // cannot wipe a card the user just created.
    const pendingCreatedRef = useRef(null);

    useEffect(() => {
        activeProjectIdRef.current = activeProject?._id;
    }, [activeProject?._id]);

    // Purpose: drop an assignee locally when that person is removed from the project.
    // Data source: activeProject.members after a member DELETE. Each entry is { user, role }.
    // Downstream: the card re-renders as Unassigned without waiting for another task GET.
    useEffect(() => {
        if (!activeProject) return;

        const allowed = new Set();
        for (const member of activeProject.members || []) {
            const id = String(member.user?._id || member.user || '');
            if (id) allowed.add(id);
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

    // The dropdown reads members for its labels. A removed member is no longer in that list,
    // so an assignee filter pointing at them would still be sent while the label said All.
    useEffect(() => {
        if (!filters.assignee || !activeProject) return;

        const stillThere = (activeProject.members || []).some((member) => {
            return String(member.user?._id || member.user || '') === filters.assignee;
        });
        if (stillThere) return;

        setFilters((prev) => (
            prev.assignee === filters.assignee ? { ...prev, assignee: '' } : prev
        ));
    }, [activeProject, filters.assignee]);

    useEffect(() => {
        if (!activeProject?._id) {
            setTasks([]);
            setLoading(false);
            return;
        }

        const projectId = activeProject._id;
        const projectChanged = String(loadedProjectIdRef.current) !== String(projectId);
        loadedProjectIdRef.current = projectId;

        // A project switch must not keep the previous board's cards on screen.
        // A filter change keeps them until this GET resolves, so the columns don't flash empty.
        if (projectChanged) {
            setTasks([]);
            setLoading(true);
        }
        setLoadError(false);

        const controller = new AbortController();

        const params = new URLSearchParams();
        if (filters.priority) params.set('priority', filters.priority);
        if (filters.assignee) params.set('assignee', filters.assignee);
        const query = params.toString();
        const endpoint = query ? `/tasks/${projectId}?${query}` : `/tasks/${projectId}`;

        const loadTasks = async () => {
            try {
                const data = await fetchWithAuth(endpoint, {
                    signal: controller.signal,
                });
                if (controller.signal.aborted) return;

                setTasks(() => {
                    const pending = pendingCreatedRef.current;
                    const pendingBelongsHere =
                        pending &&
                        String(taskProjectId(pending)) === String(projectId) &&
                        taskMatchesFilters(pending, filters) &&
                        !data.some((t) => t._id === pending._id);
                    return pendingBelongsHere ? [pending, ...data] : data;
                });
            } catch (err) {
                // A newer filter or project aborts this GET. That is not a user-facing failure.
                if (err.name === 'AbortError') return;
                setLoadError(true);
                notify.error('Could not load board data.');
            } finally {
                if (!controller.signal.aborted) setLoading(false);
            }
        };

        loadTasks();
        return () => controller.abort();
    }, [activeProject?._id, retryKey, filters.priority, filters.assignee]);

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

        // The server list is already filtered. A card that doesn't match stays off the board.
        if (!taskMatchesFilters(createdTask, filters)) {
            onCreatedTaskConsumed?.();
            return;
        }

        pendingCreatedRef.current = createdTask;
        setTasks((prev) => {
            if (prev.some((t) => t._id === createdTask._id)) return prev;
            return [createdTask, ...prev];
        });
        onCreatedTaskConsumed?.();
    }, [createdTask, activeProject?._id, onCreatedTaskConsumed, filters]);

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

        const matchesFilters = taskMatchesFilters(updatedTask, filters);

        // Keep the create-race copy in sync so a late GET cannot restore pre-edit fields.
        if (pendingCreatedRef.current?._id === updatedTask._id) {
            pendingCreatedRef.current = matchesFilters ? updatedTask : null;
        }

        // Purpose: swap one card after PUT, without refetching the whole column.
        // Data source: the task document returned by PUT /api/tasks/:id.
        // Downstream: Column filters by status, so a status change moves the card.
        // A card that no longer matches priority or assignee leaves the board.
        setTasks((prev) => {
            if (!matchesFilters) {
                return prev.filter((task) => task._id !== updatedTask._id);
            }
            return prev.map((task) => (task._id === updatedTask._id ? updatedTask : task));
        });
        onUpdatedTaskConsumed?.();
    }, [updatedTask, activeProject?._id, onUpdatedTaskConsumed, filters]);

    // Purpose: add a card another member created, unless this list already has that id.
    // Data source: `task:created` payload, same shape as the POST /api/tasks body.
    // Downstream: setTasks. The creator's POST path inserts this id too, so the some() check skips that echo.
    const handleRemoteTaskCreated = (task) => {
        if (!task || !task._id) return;

        const createdProjectId = taskProjectId(task);
        if (
            activeProject?._id &&
            createdProjectId &&
            String(createdProjectId) !== String(activeProject._id)
        ) {
            return;
        }

        // The server list is already filtered. A card that doesn't match stays off this board.
        if (!taskMatchesFilters(task, filters)) return;

        // A GET that started before this insert can come back without the card.
        // Same slot the local create path uses, so that response does not wipe it.
        pendingCreatedRef.current = task;
        setTasks((prev) => {
            if (prev.some((t) => String(t._id) === String(task._id))) return prev;
            return [task, ...prev];
        });
    };

    // Purpose: replace one card with the copy the server just saved. A later event overwrites an earlier one.
    // Data source: `task:updated` payload from PUT /api/tasks/:id.
    // Downstream: Column splits on status, so a drag on the other browser moves the card here.
    const handleRemoteTaskUpdated = (task) => {
        if (!task || !task._id) return;

        const updatedProjectId = taskProjectId(task);
        if (
            activeProject?._id &&
            updatedProjectId &&
            String(updatedProjectId) !== String(activeProject._id)
        ) {
            return;
        }

        const matchesFilters = taskMatchesFilters(task, filters);

        if (pendingCreatedRef.current && String(pendingCreatedRef.current._id) === String(task._id)) {
            pendingCreatedRef.current = matchesFilters ? task : null;
        }

        setTasks((prev) => {
            if (!matchesFilters) {
                return prev.filter((t) => String(t._id) !== String(task._id));
            }
            const exists = prev.some((t) => String(t._id) === String(task._id));
            if (!exists) return [task, ...prev];
            return prev.map((t) => (String(t._id) === String(task._id) ? task : t));
        });
    };

    // Purpose: remove a card that was deleted on the server, including one still inside the local undo window.
    // Data source: `task:deleted` payload `{ id }`.
    // Downstream: setTasks. Dropping the pending delete stops Undo from painting a card the API already removed.
    const handleRemoteTaskDeleted = (payload) => {
        const taskId = payload && payload.id;
        if (!taskId) return;

        const pending = pendingDeletesRef.current.get(taskId);
        if (pending) {
            clearTimeout(pending.timeoutId);
            pendingDeletesRef.current.delete(taskId);
            if (pending.toastId) notify.dismiss(pending.toastId);
        }

        if (pendingCreatedRef.current && String(pendingCreatedRef.current._id) === String(taskId)) {
            pendingCreatedRef.current = null;
        }

        setTasks((prev) => prev.filter((t) => String(t._id) !== String(taskId)));
    };

    useProjectSocket(activeProject?._id, {
        onTaskCreated: handleRemoteTaskCreated,
        onTaskUpdated: handleRemoteTaskUpdated,
        onTaskDeleted: handleRemoteTaskDeleted,
        // The GET effect already depends on retryKey. This is the reconnect resync, not a second socket.
        onResync: () => setRetryKey((key) => key + 1),
    });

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

        if (!createdTask || !taskMatchesFilters(createdTask, filters)) return scoped;

        const createdBelongsHere =
            !taskProjectId(createdTask) ||
            String(taskProjectId(createdTask)) === String(activeProject?._id);

        if (!createdBelongsHere) return scoped;
        if (scoped.some((t) => t._id === createdTask._id)) return scoped;
        return [createdTask, ...scoped];
    }, [tasks, createdTask, activeProject?._id, filters]);

    const filteredTasks = useMemo(() => {
        return tasksWithCreated.filter((task) => {
            return task.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
                task.description?.toLowerCase().includes(searchQuery.toLowerCase());
        });
    }, [tasksWithCreated, searchQuery]);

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

    const isOwner = roleOnProject(activeProject, user?._id) === 'owner';
    const myTasksOn = Boolean(user?._id) && filters.assignee === String(user._id);

    const assigneeOptions = [{ value: '', label: 'All Assignees', dot: 'bg-slate-400' }];
    const seenAssigneeIds = {};
    for (const member of activeProject.members || []) {
        const person = member.user;
        if (!person || !person._id || !person.name) continue;
        const id = String(person._id);
        if (seenAssigneeIds[id]) continue;
        seenAssigneeIds[id] = true;
        assigneeOptions.push({ value: id, label: person.name, dot: 'bg-slate-400' });
    }

    const toggleMyTasks = () => {
        if (!user?._id) return;
        const mine = String(user._id);
        setFilters((prev) => ({
            ...prev,
            assignee: prev.assignee === mine ? '' : mine,
        }));
    };

    const renderBoardBody = () => {
        if (loading) return <BoardSkeleton />;
        if (loadError) {
            return (
                <LoadError
                    message="Could not load board data."
                    onRetry={() => {
                        setLoading(true);
                        setRetryKey((key) => key + 1);
                    }}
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
                    />
                    <Column
                        title="In Progress"
                        status="in-progress"
                        tasks={filteredTasks}
                        onStatusChange={handleStatusChange}
                        onDeleteTask={handleDeleteTask}
                        onEditTask={handleEdit}
                    />
                    <Column
                        title="Done"
                        status="done"
                        tasks={filteredTasks}
                        onStatusChange={handleStatusChange}
                        onDeleteTask={handleDeleteTask}
                        onEditTask={handleEdit}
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
            <div className="flex flex-wrap items-center justify-between mb-5 shrink-0 gap-x-6 gap-y-3">
                <h2 className="inline-flex items-center gap-2.5 min-w-0 max-w-full text-2xl font-semibold tracking-tight text-slate-800 leading-none">
                    {/*
                      Purpose: show the open project at heading size, with the folder matched to that text.
                      Data source: activeProject.name from GET /projects.
                      Downstream: none. 1em follows this heading, so the icon stays the same height as the name.
                    */}
                    <RiFolder3Line aria-hidden="true" className="shrink-0 w-[1em] h-[1em]" />
                    <span className="min-w-0 max-w-[18rem] sm:max-w-lg truncate">
                        {activeProject.name}
                    </span>
                </h2>
                <div className="flex flex-wrap items-center justify-end gap-2">
                    <button
                        type="button"
                        onClick={toggleMyTasks}
                        className={`px-3 py-1.5 border rounded-md text-xs font-medium transition-colors ${
                            myTasksOn
                                ? 'bg-purple-600 border-purple-600 text-white'
                                : 'bg-white border-slate-200 text-slate-700 hover:border-slate-300 hover:bg-slate-50'
                        }`}
                    >
                        My Tasks
                    </button>
                    <FilterDropdown
                        value={filters.priority}
                        options={PRIORITY_OPTIONS}
                        onChange={(priority) => setFilters((prev) => ({ ...prev, priority }))}
                    />
                    <FilterDropdown
                        value={filters.assignee}
                        options={assigneeOptions}
                        onChange={(assignee) => setFilters((prev) => ({ ...prev, assignee }))}
                    />
                    <button
                        type="button"
                        onClick={() => setFilters(EMPTY_FILTERS)}
                        className="px-3 py-1.5 bg-white border border-slate-200 rounded-md text-xs font-medium text-slate-700 hover:border-slate-300 hover:bg-slate-50 transition-colors"
                    >
                        Clear filters
                    </button>
                    <button
                        type="button"
                        onClick={onOpenMembers}
                        className="px-3 py-1.5 bg-white border border-slate-200 rounded-md text-xs font-medium text-slate-700 hover:border-slate-300 hover:bg-slate-50 transition-colors"
                    >
                        Members
                    </button>
                    {isOwner && (
                        <button
                            type="button"
                            onClick={onOpenEditProject}
                            className="px-3 py-1.5 bg-white border border-slate-200 rounded-md text-xs font-medium text-slate-700 hover:border-slate-300 hover:bg-slate-50 transition-colors"
                        >
                            Edit
                        </button>
                    )}
                    {/*
                      Purpose: open the create-task modal on Todo. New cards always start there.
                      Data source: none. The click only calls the parent handler.
                      Downstream: Project sets defaultStatus to 'todo' and opens TaskModal.
                    */}
                    <button
                        type="button"
                        onClick={() => onOpenTaskModal('todo')}
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-purple-600 hover:bg-purple-700 text-white rounded-md text-xs font-semibold shadow-sm transition-colors shrink-0"
                    >
                        <RiAddLine size={14} />
                        Create task
                    </button>
                </div>
            </div>

            <div className="border-t border-slate-200/80 mb-5 shrink-0" />

            {renderBoardBody()}
        </div>
    );
};
