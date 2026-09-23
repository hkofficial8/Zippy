import React, { useState, useRef, useEffect } from 'react';
import { RiCalendarLine, RiFlagLine, RiMoreLine, RiArrowDownSLine } from 'react-icons/ri';
import { useDraggable } from '@dnd-kit/react';

/* ---------- Reusable custom dropdown ---------- */
const Dropdown = ({ value, options, onChange, triggerClass }) => {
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
                className={`flex items-center gap-1 cursor-pointer select-none ${triggerClass}`}
            >
                {current.label}
                <RiArrowDownSLine size={12} className="text-slate-400 mt-px" />
            </button>

            {open && (
                <div className="absolute right-0 bottom-6 z-50 bg-white border border-slate-200 rounded-lg overflow-hidden min-w-[120px]"
                    style={{ boxShadow: '0 4px 16px rgba(0,0,0,0.10)' }}
                >
                    {options.map((opt) => (
                        <button
                            key={opt.value}
                            onClick={() => { onChange(opt.value); setOpen(false); }}
                            className={`w-full text-left px-3 py-2 text-xs font-medium transition-colors flex items-center gap-2
                                ${value === opt.value
                                    ? 'bg-slate-50 text-slate-900 font-semibold'
                                    : 'text-slate-600 hover:bg-slate-50 hover:text-slate-900'
                                }`}
                        >
                            {opt.dot && <span className={`w-2 h-2 rounded-full flex-shrink-0 ${opt.dot}`} />}
                            {opt.label}
                        </button>
                    ))}
                </div>
            )}
        </div>
    );
};

const STATUS_OPTIONS = [
    { value: 'todo',        label: 'Todo',        dot: 'bg-slate-400' },
    { value: 'in-progress', label: 'In Progress', dot: 'bg-purple-400' },
    { value: 'done',        label: 'Done',        dot: 'bg-emerald-500' },
];

/* ---------- TaskCard ---------- */
export const TaskCard = ({ task, onStatusChange, onDelete, onEdit, isOverlay = false }) => {
    const [menuOpen, setMenuOpen] = useState(false);
    const menuRef = useRef(null);

    // Overlay is a visual clone following the pointer — it must not register as a second draggable.
    const { ref, isDragging } = useDraggable({
        // Overlay clone must not share the source id or it collides in the registry.
        id: isOverlay ? `overlay-${task._id}` : task._id,
        type: 'item',
        data: { status: task.status },
        disabled: isOverlay,
    });

    useEffect(() => {
        if (!menuOpen) return;
        const handler = (e) => {
            if (menuRef.current && !menuRef.current.contains(e.target)) setMenuOpen(false);
        };
        document.addEventListener('mousedown', handler);
        return () => document.removeEventListener('mousedown', handler);
    }, [menuOpen]);

    const isOverdue = task.dueDate && new Date(task.dueDate) < new Date();

    const priorityColor =
        task.priority === 'high'   ? 'text-red-500' :
        task.priority === 'medium' ? 'text-amber-500' :
        'text-blue-400';

    const priorityLabel =
        task.priority === 'high'   ? 'High Priority' :
        task.priority === 'medium' ? 'Medium Priority' :
        task.priority === 'low'    ? 'Low Priority' : 'Normal';

    return (
        <div
            ref={isOverlay ? undefined : ref}
            className={`bg-white/80 border border-slate-200/60 rounded-md p-3.5 group ${
                isOverlay
                    ? 'w-[270px] shadow-lg cursor-grabbing'
                    : isDragging
                        ? 'opacity-50'
                        : 'cursor-grab'
            }`}
        >
            {/* Card Header */}
            <div className="flex items-start justify-between gap-2">
                <h4 className="font-semibold text-slate-800 text-sm leading-snug">
                    {task.title}
                </h4>
                {!isOverlay && (
                    <div
                        className="relative flex-shrink-0"
                        ref={menuRef}
                        onPointerDown={(e) => e.stopPropagation()}
                    >
                        <button
                            type="button"
                            onClick={(e) => {
                                e.stopPropagation();
                                setMenuOpen((open) => !open);
                            }}
                            className="text-slate-400 hover:text-slate-700 transition-all"
                            title="Task options"
                        >
                            <RiMoreLine size={15} />
                        </button>
                        {menuOpen && (
                            <div
                                className="absolute right-0 top-6 z-50 bg-white border border-slate-200 rounded-lg overflow-hidden min-w-[112px]"
                                style={{ boxShadow: '0 4px 16px rgba(0,0,0,0.10)' }}
                            >


                                <button
                                    type="button"
                                    onClick={(e) => {
                                        e.stopPropagation();
                                        setMenuOpen(false);
                                        // Purpose: open the shared modal in edit mode for this card.
                                        // Data source: the task object already rendered on this card.
                                        // Downstream: Column -> Board -> Dashboard -> TaskModal.
                                        onEdit?.(task);
                                    }}
                                    className="w-full text-left px-3 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50"
                                >
                                    Edit
                                </button>

                                <button
                                    type="button"
                                    onClick={(e) => {
                                        e.stopPropagation();
                                        setMenuOpen(false);
                                        onDelete?.(task._id);
                                    }}
                                    className="w-full text-left px-3 py-2 text-xs font-medium text-red-600 hover:bg-red-50"
                                >
                                    Delete
                                </button>

                               
                            

                            </div>
                        )}
                    </div>
                )}
            </div>

            {/* Separator + description */}
            {task.description && (
                <>
                    <div className="border-t border-slate-100 my-2.5" />
                    <p className="text-slate-400 text-xs line-clamp-2 font-normal">
                        {task.description}
                    </p>
                </>
            )}

            {/* Footer */}
            <div className="pt-2.5 border-t border-slate-100 mt-2.5 flex items-center justify-between text-[11px] text-slate-500">
                {/* Due Date */}
                <div className="flex items-center gap-1 cursor-pointer">
                    <span className={`cursor-pointer ${isOverdue ? 'text-red-400' : 'text-slate-400'}`}>
                        <RiCalendarLine size={13} />
                    </span>
                    <span className={`cursor-pointer font-medium ${isOverdue ? 'text-red-500' : 'text-slate-400'}`}>
                        {task.dueDate
                            ? new Date(task.dueDate).toLocaleDateString('en-US', { month: 'short', day: 'numeric' })
                            : '—'}
                    </span>
                </div>

                {/* Priority */}
                <div className="flex items-center gap-1 cursor-pointer">
                    <span className={`cursor-pointer ${priorityColor}`}>
                        <RiFlagLine size={13} />
                    </span>
                    <span className={`font-semibold cursor-pointer ${priorityColor}`}>
                        {priorityLabel}
                    </span>
                </div>

                {/* Status custom dropdown */}
                <Dropdown
                    value={task.status}
                    options={STATUS_OPTIONS}
                    onChange={(val) => onStatusChange?.(task._id, val)}
                    triggerClass="text-[11px] font-semibold text-slate-600 bg-slate-100 hover:bg-slate-200 px-2 py-1 rounded-md transition-colors"
                />
            </div>
        </div>
    );
};