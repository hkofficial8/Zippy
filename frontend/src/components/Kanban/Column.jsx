// src/components/kanban/Column.jsx
import React from 'react';
import { RiMoreLine, RiAddLine } from 'react-icons/ri';
import { useDroppable } from '@dnd-kit/react';
import { TaskCard } from './TaskCard.jsx';

export const Column = ({ title, status, tasks = [], onStatusChange, onDeleteTask, onQuickAdd, onEditTask }) => {
    const columnTasks = tasks.filter((task) => task.status === status);

    // Column id === Task.status so onDragEnd can persist without a lookup table.
    // Cards are not droppable; the column rect includes them, so a drop on a card still hits this column.
    const { ref, isDropTarget } = useDroppable({
        id: status,
        accept: 'item',
    });

    const getColumnStyle = () => {
        switch (status) {
            case 'todo':
                return {
                    outerBg: 'bg-[#F5F5F5]',
                    border: 'border-[#DEDEDE]',
                    badge: 'bg-slate-200 text-slate-600',
                    dot: 'bg-slate-500',
                };
            case 'in-progress':
                return {
                    outerBg: 'bg-[#F5F5F5]',
                    border: 'border-[#D5CEEB]',
                    badge: 'bg-[#DDD6F0] text-purple-700',
                    dot: 'bg-purple-400',
                };
            case 'done':
                return {
                    outerBg: 'bg-[#F5F5F5]',
                    border: 'border-[#C9E0D3]',
                    badge: 'bg-[#D0EAD9] text-emerald-700',
                    dot: 'bg-emerald-500',
                };
            default:
                return {
                    outerBg: 'bg-[#EBEBEB]',
                    border: 'border-[#DEDEDE]',
                    badge: 'bg-slate-200 text-slate-600',
                    dot: 'bg-slate-500',
                };
        }
    };

    const style = getColumnStyle();

    return (
        <div
            ref={ref}
            className={`flex-1 min-w-[270px] max-w-[340px] flex flex-col rounded-lg border ${style.border} ${style.outerBg} p-3 ${
                isDropTarget ? 'ring-2 ring-purple-400 ring-offset-1' : ''
            }`}
        >
            {/* Column Header */}
            <div className="flex items-center justify-between mb-3 px-1">
                <div className="flex items-center gap-2">
                    <span className={`inline-flex items-center gap-1.5 text-xs font-semibold px-2.5 py-1 rounded-full ${style.badge}`}>
                        <span className={`w-1.5 h-1.5 rounded-full ${style.dot}`}></span>
                        {title}
                    </span>
                    <span className="text-xs font-bold text-slate-400">
                        {columnTasks.length}
                    </span>
                </div>

                <div className="flex items-center gap-1">
                    <button
                        onClick={() => onQuickAdd(status)}
                        className="text-slate-400 hover:text-slate-700 transition-colors p-1 rounded-md"
                        title="Add task"
                    >
                        <RiAddLine size={15} />
                    </button>
                    <button className="text-slate-400 hover:text-slate-600 transition-colors p-1 rounded-md">
                        <RiMoreLine size={15} />
                    </button>
                </div>
            </div>

            {/* Task Stack — min-h keeps empty columns a real drop target */}
            <div className="space-y-2 mb-2 min-h-16">
                {columnTasks.length === 0 ? (
                    <div className="h-16 border border-dashed border-slate-300/70 rounded-md flex items-center justify-center text-xs text-slate-400">
                        No tickets
                    </div>
                ) : (
                    columnTasks.map((task) => (
                        <TaskCard
                            key={task._id}
                            task={task}
                            onStatusChange={onStatusChange}
                            onDelete={onDeleteTask}
                            onEdit={onEditTask}
                        />
                    ))
                )}
            </div>
        </div>
    );
};