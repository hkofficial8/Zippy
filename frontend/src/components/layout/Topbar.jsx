// src/components/layout/Topbar.jsx
import { useState, useRef, useEffect } from 'react';
import { RiSearchLine, RiLogoutBoxLine, RiLockPasswordLine } from 'react-icons/ri';
import { useAuth } from '../../context/AuthContext.jsx';
import { ChangePasswordModal } from '../modals/ChangePasswordModal.jsx';

export const Topbar = ({ searchQuery, onSearchChange }) => {
    const { user, logout } = useAuth();
    const [profileOpen, setProfileOpen] = useState(false);
    const [passwordOpen, setPasswordOpen] = useState(false);
    const dropRef = useRef(null);

    // Close dropdown on outside click
    useEffect(() => {
        const handler = (e) => {
            if (dropRef.current && !dropRef.current.contains(e.target)) {
                setProfileOpen(false);
            }
        };
        document.addEventListener('mousedown', handler);
        return () => document.removeEventListener('mousedown', handler);
    }, []);

    return (
        <header className="h-14 bg-[#F8F9FA] border-b border-slate-200/70 px-6 flex items-center justify-between flex-shrink-0">
            {/* Search stays 320px so it anchors left instead of stretching into a hollow bar */}
            <div className="flex-1 max-w-[320px]">
                <div className="relative">
                    <span className="absolute inset-y-0 left-0 flex items-center pl-3.5 pointer-events-none text-slate-400">
                        <RiSearchLine size={16} />
                    </span>
                    <input
                        type="text"
                        value={searchQuery}
                        onChange={(e) => onSearchChange(e.target.value)}
                        placeholder="Search tickets, projects..."
                        className="w-full h-10 pl-10 pr-4 text-sm bg-slate-50 border border-slate-200 rounded-[10px] text-slate-800 placeholder-slate-400 focus:outline-none focus:bg-white focus:border-[#6D4CFF]/40 focus:ring-2 focus:ring-[#6D4CFF]/15 transition-all"
                    />
                </div>
            </div>

            {/* User Actions */}
            <div className="flex items-center gap-3 ml-4">
                {/* Profile avatar with dropdown */}
                <div className="relative" ref={dropRef}>
                    <button
                        onClick={() => setProfileOpen(!profileOpen)}
                        className="w-8 h-8 rounded-md bg-purple-100 border border-purple-200 flex items-center justify-center text-xs font-bold text-purple-700 hover:bg-purple-200 transition-colors"
                    >
                        {user?.name ? user.name.charAt(0).toUpperCase() : 'U'}
                    </button>

                    {profileOpen && (
                        <div className="absolute right-0 top-10 w-52 bg-white border border-slate-200 rounded-md z-50 overflow-hidden">
                            <div className="px-3 py-2.5 border-b border-slate-100">
                                <p className="text-xs font-semibold text-slate-700 truncate">{user?.name || 'User'}</p>
                                <p className="text-[11px] text-slate-400 truncate">{user?.email || ''}</p>
                            </div>
                            {!user?.isDemo && (
                                <button
                                    type="button"
                                    onClick={() => { setProfileOpen(false); setPasswordOpen(true); }}
                                    className="w-full flex items-center gap-2 px-3 py-2 text-xs font-medium text-slate-600 hover:bg-slate-50 transition-colors"
                                >
                                    <RiLockPasswordLine size={14} />
                                    Change password
                                </button>
                            )}
                            <button
                                type="button"
                                onClick={() => { setProfileOpen(false); logout(); }}
                                className="w-full flex items-center gap-2 px-3 py-2 text-xs font-medium text-red-500 hover:bg-red-50 transition-colors"
                            >
                                <RiLogoutBoxLine size={14} />
                                Logout
                            </button>
                        </div>
                    )}
                </div>
            </div>
            <ChangePasswordModal isOpen={passwordOpen} onClose={() => setPasswordOpen(false)} />
        </header>
    );
};