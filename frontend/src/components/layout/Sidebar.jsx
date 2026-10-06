// src/components/layout/Sidebar.jsx
import { useState } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import {
    RiDashboardLine,
    RiFolder3Line,
    RiAddLine,
    RiArrowDownSLine,
    RiArrowRightSLine,
    RiQuestionLine,
} from 'react-icons/ri';

export const Sidebar = ({
    projects = [],
    activeProjectId,
    onSelectProject,
    onOpenCreateProject
}) => {
    const [isProjectsOpen, setIsProjectsOpen] = useState(true);
    const [isContactOpen, setIsContactOpen] = useState(false);
    const navigate = useNavigate();
    const location = useLocation();
    const onDashboard = location.pathname === '/dashboard';

    const navItems = [
        { icon: <RiDashboardLine size={17} />, label: 'Dashboard', active: onDashboard, path: '/dashboard' },
    ];

    return (
        <>
        <aside className="w-60 bg-[#F8F9FA] border-r border-slate-200/70 h-screen flex flex-col justify-between py-5 px-3 flex-shrink-0">
            <div>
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

                {/* Workspace Project Tree */}
                <div>
                    {/*
                      One chrome row: left cluster toggles the list, + stays mounted
                      so collapse never hides the create action.
                    */}
                    <div className="flex items-center justify-between px-3 py-2 mb-1">
                        <button
                            type="button"
                            onClick={() => setIsProjectsOpen((open) => !open)}
                            aria-expanded={isProjectsOpen}
                            className="flex items-center gap-3 min-w-0 text-sm font-semibold text-slate-800 hover:text-slate-900 transition-colors"
                        >
                            <span className="text-slate-700">
                                <RiFolder3Line size={17} />
                            </span>
                            <span className="flex items-center gap-1">
                                Projects
                                {isProjectsOpen ? <RiArrowDownSLine size={16} /> : <RiArrowRightSLine size={16} />}
                            </span>
                        </button>

                        <button
                            type="button"
                            onClick={onOpenCreateProject}
                            aria-label="Add project"
                            className="w-6 h-6 flex items-center justify-center rounded-md text-slate-400 hover:bg-slate-100 hover:text-slate-700 transition-colors"
                        >
                            <RiAddLine size={14} />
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
                                        <li key={proj._id}>
                                            <button
                                                onClick={() => onSelectProject(proj._id)}
                                                className={`w-full text-left px-3 py-2 rounded-md text-sm transition-colors flex items-center gap-2 ${
                                                    isActive
                                                        ? 'bg-[#F4F1FF] font-medium text-slate-900'
                                                        : 'font-medium text-slate-500 hover:bg-[#F2F3F8] hover:text-slate-800'
                                                }`}
                                            >
                                                {/* Icon inherits row hierarchy — no purple link color */}
                                                <span className={isActive ? 'text-slate-700' : 'text-slate-400'}>
                                                    <RiFolder3Line size={15} />
                                                </span>
                                                <span className="truncate min-w-0">{proj.name}</span>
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