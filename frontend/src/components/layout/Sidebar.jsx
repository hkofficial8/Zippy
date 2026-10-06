// src/components/layout/Sidebar.jsx
import { useState } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import {
    RiDashboardLine,
    RiFolder3Line,
    RiAddLine,
    RiQuestionLine,
} from 'react-icons/ri';
import { colorTheme } from '../../utils/projectColors.js';

export const Sidebar = ({
    projects = [],
    activeProjectId,
    onSelectProject,
    onOpenCreateProject
}) => {
    const [isContactOpen, setIsContactOpen] = useState(false);
    const navigate = useNavigate();
    const location = useLocation();
    const onDashboard = location.pathname === '/dashboard';

    const navItems = [
        { icon: <RiDashboardLine size={17} />, label: 'Dashboard', active: onDashboard, path: '/dashboard' },
    ];

    return (
        <>
        <aside className="w-60 bg-[#F8F9FA] border-r border-slate-200/70 h-screen flex flex-col py-5 px-3 flex-shrink-0">
            <div className="flex-1 min-h-0 flex flex-col">
                {/* Brand Header */}
                <div className="px-3 py-1 mb-6">
                    <span className="font-bold text-2xl text-purple-600 tracking-tight">
                        Zippy
                    </span>
                </div>

                {/* Navigation Links */}
                <nav className="space-y-0.5 mb-4">
                    {navItems.map(({ icon, label, active, path }) => (
                        <button
                            key={label}
                            type="button"
                            onClick={() => {
                                if (path) navigate(path);
                            }}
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

                {/*
                  Purpose: list every project. The row is not a toggle, so the list stays open.
                  Data source: `projects` from GET /projects, passed in by Layout.
                  Downstream: onSelectProject(id) navigates to that board.
                */}
                <div className="flex flex-col flex-1 min-h-0">
                    <div className="flex items-center justify-between px-3 pt-2 pb-1.5 shrink-0">
                        <span className="text-xs font-semibold uppercase tracking-wider text-slate-400">
                            Projects
                        </span>

                        <button
                            type="button"
                            onClick={onOpenCreateProject}
                            aria-label="Add project"
                            className="w-6 h-6 flex items-center justify-center rounded-md text-slate-400 hover:bg-slate-100 hover:text-slate-700 transition-colors"
                        >
                            <RiAddLine size={14} />
                        </button>
                    </div>

                    <ul className="space-y-0.5 overflow-y-auto min-h-0 pl-2">
                        {projects.length === 0 ? (
                            <li className="text-xs text-slate-400 pl-3 py-1.5">No active projects</li>
                        ) : (
                            projects.map((proj) => {
                                const isActive = String(proj._id) === String(activeProjectId);
                                const theme = colorTheme(proj.color);
                                return (
                                    <li key={proj._id}>
                                        <button
                                            onClick={() => onSelectProject(proj._id)}
                                            className={`w-full text-left pl-3 pr-3 py-1.5 rounded-md text-xs transition-colors flex items-center gap-2 ${
                                                isActive
                                                    ? `${theme.active} font-medium text-slate-900`
                                                    : `font-medium text-slate-500 ${theme.hover} hover:text-slate-800`
                                            }`}
                                        >
                                            <span className={theme.icon}>
                                                <RiFolder3Line size={13} />
                                            </span>
                                            <span className="truncate min-w-0">{proj.name}</span>
                                        </button>
                                    </li>
                                );
                            })
                        )}
                    </ul>
                </div>
            </div>

            {/* Footer stays pinned while the project list above scrolls */}
            <div className="pt-4 border-t border-slate-200/70 flex items-center gap-2 px-1 shrink-0">
                <button
                    type="button"
                    onClick={() => setIsContactOpen(true)}
                    className="flex items-center gap-2 text-xs font-medium text-slate-500 hover:text-slate-800 py-2 px-3 rounded-md hover:bg-slate-200/40 transition-colors"
                >
                    <RiQuestionLine size={15} />
                    Contact
                </button>
            </div>
        </aside>

        {/*
          Purpose: show the support email. No API call.
          Data source: the address written below.
          Downstream: setIsContactOpen(false) closes it.
        */}
        {isContactOpen && (
            <div
                className="fixed inset-0 bg-slate-900/40 backdrop-blur-sm z-50 flex items-center justify-center p-4"
                onClick={() => setIsContactOpen(false)}
            >
                <div
                    role="dialog"
                    aria-labelledby="contact-title"
                    className="bg-white border border-slate-100 rounded-2xl max-w-md w-full p-6 shadow-xl"
                    onClick={(e) => e.stopPropagation()}
                >
                    <div className="flex justify-between items-center mb-5 pb-3 border-b border-slate-100">
                        <h3 id="contact-title" className="text-lg font-bold text-slate-800">Contact</h3>
                        <button
                            type="button"
                            onClick={() => setIsContactOpen(false)}
                            className="text-slate-400 hover:text-slate-600 text-sm font-semibold"
                        >
                            Close
                        </button>
                    </div>
                    <p className="text-sm text-slate-600">Contact us at this email.</p>
                    <a
                        href="mailto:hkofficial@gmail.com"
                        className="mt-2 inline-block text-sm font-semibold text-purple-600 hover:text-purple-700"
                    >
                        hkofficial@gmail.com
                    </a>
                </div>
            </div>
        )}
        </>
    );
};