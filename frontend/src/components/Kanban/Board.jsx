// src/components/kanban/Board.jsx
import { useState, useEffect, useMemo, useRef } from 'react';
import { RiFolder3Line, RiArrowDownSLine } from 'react-icons/ri';
import { Column } from './Column.jsx';
import { fetchWithAuth } from '../../services/api.js';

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

export const Board = ({ activeProject, searchQuery, onOpenTaskModal, refreshTrigger }) => {
    const [tasks, setTasks] = useState([]);
    const [loading, setLoading] = useState(false);
    const [priorityFilter, setPriorityFilter] = useState('All');

    useEffect(() => {
        if (!activeProject?._id) return;

        const loadTasks = async () => {
            setLoading(true);
            try {
                const data = await fetchWithAuth(`/tasks/${activeProject._id}`);
                setTasks(data);
            } catch (err) {
                console.error('Failed to load board tasks:', err.message);
            } finally {
                setLoading(false);
            }
        };

        loadTasks();
    }, [activeProject?._id, refreshTrigger]);

    const handleStatusChange = async (taskId, newStatus) => {
        setTasks((prevTasks) =>
            prevTasks.map((t) => (t._id === taskId ? { ...t, status: newStatus } : t))
        );

        try {
            await fetchWithAuth(`/tasks/${taskId}`, {
                method: 'PUT',
                body: JSON.stringify({ status: newStatus }),
            });
        } catch (err) {
            const data = await fetchWithAuth(`/tasks/${activeProject._id}`);
            setTasks(data);
        }
    };

    const handleDeleteTask = async (taskId) => {
        if (!window.confirm('Delete this ticket?')) return;
        setTasks((prev) => prev.filter((t) => t._id !== taskId));
        try {
            await fetchWithAuth(`/tasks/${taskId}`, { method: 'DELETE' });
        } catch (err) {
            console.error(err);
        }
    };

    const filteredTasks = useMemo(() => {
        return tasks.filter((task) => {
            const matchesSearch =
                task.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
                task.description?.toLowerCase().includes(searchQuery.toLowerCase());

            const matchesPriority =
                priorityFilter === 'All' || task.priority === priorityFilter;

            return matchesSearch && matchesPriority;
        });
    }, [tasks, searchQuery, priorityFilter]);

    if (!activeProject) {
        return (
            <div className="h-full flex items-center justify-center text-slate-400 font-medium text-sm">
                Select or create a project workspace to get started.
            </div>
        );
    }

    return (
        <div className="h-full flex flex-col">
            {/* Project Title Bar */}
            <div className="flex items-center justify-between mb-5">
                <div className="flex items-center gap-2.5">
                    <span className="text-purple-500"><RiFolder3Line size={20} /></span>
                    <h2 className="text-xl font-bold text-slate-800 tracking-tight">
                        {activeProject.name}
                    </h2>
                </div>
                {/* Priority Filter */}
                <FilterDropdown
                    value={priorityFilter}
                    options={PRIORITY_OPTIONS}
                    onChange={setPriorityFilter}
                />
            </div>

            {/* Separator */}
            <div className="border-t border-slate-200/80 mb-5" />


            {loading ? (
                <div className="flex-1 flex items-center justify-center text-xs font-medium text-slate-400">
                    Loading board data...
                </div>
            ) : (
                <div className="flex-1 flex gap-4 overflow-x-auto pb-4 items-start">
                    <Column
                        title="Todo"
                        status="todo"
                        tasks={filteredTasks}
                        onStatusChange={handleStatusChange}
                        onDeleteTask={handleDeleteTask}
                        onQuickAdd={(s) => onOpenTaskModal(s)}
                    />
                    <Column
                        title="In Progress"
                        status="in-progress"
                        tasks={filteredTasks}
                        onStatusChange={handleStatusChange}
                        onDeleteTask={handleDeleteTask}
                        onQuickAdd={(s) => onOpenTaskModal(s)}
                    />
                    <Column
                        title="Done"
                        status="done"
                        tasks={filteredTasks}
                        onStatusChange={handleStatusChange}
                        onDeleteTask={handleDeleteTask}
                        onQuickAdd={(s) => onOpenTaskModal(s)}
                    />
                </div>
            )}
        </div>
    );
};