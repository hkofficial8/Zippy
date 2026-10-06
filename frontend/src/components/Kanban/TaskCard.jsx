import React, { useState, useRef, useEffect } from 'react';
import { RiCalendarLine, RiFlagLine, RiMoreLine, RiArrowDownSLine } from 'react-icons/ri';
import { useDraggable } from '@dnd-kit/react';

/* ---------- Reusable custom dropdown ---------- */
const Dropdown = ({ value, options, onChange, triggerClass }) => {
    const [open, setOpen] = useState(false);
    const [menuPos, setMenuPos] = useState(null);
    const ref = useRef(null);
    const buttonRef = useRef(null);
    const menuRef = useRef(null);
    const current = options.find((o) => o.value === value) || options[0];

    // Purpose: keep every status option on screen, above or below the pill.
    // Data source: the button and menu sizes from the viewport, after the menu has rendered.
    // Downstream: the menu is position:fixed, so the column scroll box cannot clip it.
    const placeMenu = () => {
        const button = buttonRef.current;
        const menu = menuRef.current;
        if (!button || !menu) return;

        const rect = button.getBoundingClientRect();
        const menuHeight = menu.offsetHeight;
        const menuWidth = menu.offsetWidth;
        const gap = 4;
        const spaceBelow = window.innerHeight - rect.bottom;
        const spaceAbove = rect.top;
        const openUp = spaceBelow < menuHeight + gap && spaceAbove > spaceBelow;

        let top = openUp ? rect.top - gap - menuHeight : rect.bottom + gap;
        top = Math.max(8, Math.min(top, window.innerHeight - menuHeight - 8));

        const left = Math.max(8, Math.min(rect.right - menuWidth, window.innerWidth - menuWidth - 8));
        setMenuPos({ top, left });
    };

    useEffect(() => {
        if (!open) return undefined;

        placeMenu();
        const onMove = () => placeMenu();
        window.addEventListener('resize', onMove);
        window.addEventListener('scroll', onMove, true);
        return () => {
            window.removeEventListener('resize', onMove);
            window.removeEventListener('scroll', onMove, true);
        };
    }, [open]);

    useEffect(() => {
        const handler = (e) => { if (ref.current && !ref.current.contains(e.target)) setOpen(false); };
        document.addEventListener('mousedown', handler);
        return () => document.removeEventListener('mousedown', handler);
    }, []);

    return (
        <div className="relative" ref={ref}>
            <button
                ref={buttonRef}
                onClick={() => {
                    setMenuPos(null);
                    setOpen((isOpen) => !isOpen);
                }}
                className={`flex items-center gap-1 cursor-pointer select-none ${triggerClass}`}
            >
                {current.label}
                <RiArrowDownSLine size={12} className="text-slate-400 mt-px" />
            </button>

            {open && (
                <div
                    ref={menuRef}
                    className="fixed z-50 bg-white border border-slate-200 rounded-lg overflow-hidden min-w-[120px]"
                    style={{
                        boxShadow: '0 4px 16px rgba(0,0,0,0.10)',
                        top: menuPos ? menuPos.top : 0,
                        left: menuPos ? menuPos.left : 0,
                        visibility: menuPos ? 'visible' : 'hidden',
                    }}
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

// Purpose: render the shared card layout. This component does not call the drag hook.
// Data source: a task document. projectName is set only on the dashboard.
// Downstream: TaskCard adds drag and the menu. Dashboard links this body to the board.
export const TaskCardBody = ({
    task,
    projectName = '',
    headerAction = null,
    footerStatus = null,
    cardRef,
    className,
}) => {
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
        <div ref={cardRef} className={className}>
            <div className="flex items-start justify-between gap-2">
                <h4 className="font-semibold text-slate-800 text-sm leading-snug">
                    {task.title}
                </h4>
                {headerAction}
            </div>

            {task.description && (
                <>
                    <div className="border-t border-slate-100 my-2.5" />
                    <p className="text-slate-400 text-xs line-clamp-2 font-normal">
                        {task.description}
                    </p>
                </>
            )}

            <p className="text-[11px] font-medium text-slate-500 mt-2">
                {task.assignee?.name || 'Unassigned'}
            </p>

            {projectName && (
                <p className="text-[11px] font-medium text-purple-600 mt-1">
                    {projectName}
                </p>
            )}

            <div className="pt-2.5 border-t border-slate-100 mt-2.5 flex items-center justify-between text-[11px] text-slate-500">
                <div className="flex items-center gap-1">
                    <span className={isOverdue ? 'text-red-400' : 'text-slate-400'}>
                        <RiCalendarLine size={13} />
                    </span>
                    <span className={`font-medium ${isOverdue ? 'text-red-500' : 'text-slate-400'}`}>
                        {task.dueDate
                            ? new Date(task.dueDate).toLocaleDateString('en-US', { month: 'short', day: 'numeric' })
                            : '—'}
                    </span>
                </div>

                <div className="flex items-center gap-1">
                    <span className={priorityColor}>
                        <RiFlagLine size={13} />
                    </span>
                    <span className={`font-semibold ${priorityColor}`}>
                        {priorityLabel}
                    </span>
                </div>

                {footerStatus}
            </div>
        </div>
    );
};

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

    const cardClass = `bg-white/80 border border-slate-200/60 rounded-md p-3.5 group ${
        isOverlay
            ? 'w-[270px] shadow-lg cursor-grabbing'
            : isDragging
                ? 'opacity-50'
                : 'cursor-grab'
    }`;

    const menu = !isOverlay ? (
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
                className="inline-flex items-center justify-center w-8 h-8 -mr-1.5 -mt-1 rounded-md text-slate-500 hover:text-slate-800 hover:bg-slate-100 cursor-pointer"
                title="Task options"
            >
                <RiMoreLine size={18} />
            </button>
            {menuOpen && (
                <div
                    className="absolute right-0 top-full mt-1 z-50 bg-white border border-slate-200 rounded-lg overflow-hidden min-w-[112px]"
                    style={{ boxShadow: '0 4px 16px rgba(0,0,0,0.10)' }}
                >
                    <button
                        type="button"
                        onClick={(e) => {
                            e.stopPropagation();
                            setMenuOpen(false);
                            // Purpose: open the shared modal in edit mode for this card.
                            // Data source: the task object already rendered on this card.
                            // Downstream: Column -> Board -> Project page -> TaskModal.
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
    ) : null;

    const statusControl = (
        <Dropdown
            value={task.status}
            options={STATUS_OPTIONS}
            onChange={(val) => onStatusChange?.(task._id, val)}
            triggerClass="text-[11px] font-semibold text-slate-600 bg-slate-100 hover:bg-slate-200 px-2 py-1 rounded-md transition-colors"
        />
    );

    return (
        <TaskCardBody
            task={task}
            cardRef={isOverlay ? undefined : ref}
            className={cardClass}
            headerAction={menu}
            footerStatus={statusControl}
        />
    );
};

// Purpose: turn a status value into the words shown on a view-only card.
// Data source: task.status from GET /api/tasks/assigned/me.
// Downstream: Dashboard renders this text instead of the board's status dropdown.
export const statusLabelFor = (status) => {
    const match = STATUS_OPTIONS.find((option) => option.value === status);
    if (!match) return 'Todo';
    return match.label;
};
