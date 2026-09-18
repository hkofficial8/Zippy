// src/components/layout/Sidebar.jsx
import { useState } from 'react';
import {
    RiDashboardLine,
    RiTeamLine,
    RiSettings3Line,
    RiFolder3Line,
    RiAddLine,
    RiArrowDownSLine,
    RiArrowRightSLine,
    RiQuestionLine,
    RiFlashlightLine,
    RiMoreLine,
} from 'react-icons/ri';

export const Sidebar = ({
    projects = [],
    activeProjectId,
    onSelectProject,
    onOpenCreateProject
}) => {
    const [isProjectsOpen, setIsProjectsOpen] = useState(true);

    const navItems = [
        { icon: <RiDashboardLine size={17} />, label: 'Dashboard', active: true },
        { icon: <RiTeamLine size={17} />, label: 'Teams' },
        { icon: <RiSettings3Line size={17} />, label: 'Settings' },
    ];

    return (
        <aside className="w-60 bg-[#F8F9FA] border-r border-slate-200/70 h-screen flex flex-col justify-between py-5 px-3 flex-shrink-0">
            <div>
                {/* Brand Header */}
                <div className="flex items-center gap-2.5 px-2 py-1 mb-6">
                    <div className="w-7 h-7 bg-purple-600 rounded-md flex items-center justify-center font-bold text-white">
                        <RiFlashlightLine size={15} />
                    </div>
                    <span className="font-bold text-[15px] text-slate-800 tracking-tight">
                        TaskBoard
                    </span>
                </div>

                {/* Navigation Links */}
                <nav className="space-y-0.5 mb-4">
                    {navItems.map(({ icon, label, active }) => (
                        <button
                            key={label}
                            className={`w-full flex items-center gap-3 px-3 py-2 text-sm rounded-md transition-colors ${
                                active
                                    ? 'font-semibold text-slate-800 bg-slate-200/60'
                                    : 'font-medium text-slate-500 hover:bg-slate-200/40 hover:text-slate-800'
                            }`}
                        >
                            <span className={active ? 'text-slate-700' : 'text-slate-400'}>{icon}</span>
                            {label}
                        </button>
                    ))}
                </nav>

                {/* Divider */}
                <div className="border-t border-slate-200/80 my-3 mx-2" />

                {/* Workspace Project Tree */}
                <div>
                    {/* Add New Project button — ABOVE projects list */}
                    <button
                        onClick={onOpenCreateProject}
                        className="w-full flex items-center gap-2 px-3 py-2 mb-2 text-[13px] font-semibold text-slate-700 hover:text-purple-700 hover:bg-slate-200/50 rounded-md transition-colors"
                    >
                        <RiAddLine size={14} />
                        Add new project
                    </button>

                    {/* Projects header row */}
                    <div className="flex items-center justify-between px-2 mb-1">
                        <button
                            onClick={() => setIsProjectsOpen(!isProjectsOpen)}
                            className="flex items-center gap-1 text-[11px] font-bold text-slate-400 uppercase tracking-wider hover:text-slate-600 transition-colors"
                        >
                            <span>{isProjectsOpen ? <RiArrowDownSLine size={14} /> : <RiArrowRightSLine size={14} />}</span>
                            Projects
                        </button>
                    </div>

                    {isProjectsOpen && (
                        <ul className="space-y-0.5">
                            {projects.length === 0 ? (
                                <li className="text-xs text-slate-400 px-3 py-1.5">No active projects</li>
                            ) : (
                                projects.map((proj) => {
                                    const isActive = proj._id === activeProjectId;
                                    return (
                                        <li key={proj._id} className="group/proj flex items-center gap-1">
                                            <button
                                                onClick={() => onSelectProject(proj._id)}
                                                className={`flex-1 text-left px-3 py-2 rounded-md text-sm transition-colors flex items-center gap-2 ${
                                                    isActive
                                                        ? 'font-semibold text-purple-600'
                                                        : 'font-medium text-slate-500 hover:bg-slate-200/40 hover:text-slate-800'
                                                }`}
                                            >
                                                <span className={isActive ? 'text-purple-500' : 'text-slate-400'}>
                                                    <RiFolder3Line size={15} />
                                                </span>
                                                <span className="truncate">{proj.name}</span>
                                            </button>
                                            {/* Three-dot menu for project */}
                                            <button className="opacity-0 group-hover/proj:opacity-100 text-slate-400 hover:text-slate-700 pr-1 transition-all">
                                                <RiMoreLine size={15} />
                                            </button>
                                        </li>
                                    );
                                })
                            )}
                        </ul>
                    )}
                </div>
            </div>

            {/* Footer */}
            <div className="pt-4 border-t border-slate-200/70 flex items-center gap-2 px-1">
                <button className="flex items-center gap-2 text-xs font-medium text-slate-500 hover:text-slate-800 py-2 px-3 rounded-md hover:bg-slate-200/40 transition-colors">
                    <RiQuestionLine size={15} />
                    Help
                </button>
            </div>
        </aside>
    );
};