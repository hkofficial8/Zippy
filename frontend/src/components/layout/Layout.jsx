import { Sidebar } from './Sidebar.jsx';
import { Topbar } from './Topbar.jsx';
import { useAuth } from '../../context/AuthContext.jsx';

export const Layout = ({
    children,
    projects,
    activeProjectId,
    onSelectProject,
    onOpenCreateProject,
    searchQuery,
    onSearchChange
}) => {
    const { user } = useAuth();

    return (
        <div className="flex h-dvh bg-[#F8F9FA] overflow-hidden font-sans">
            <Sidebar
                projects={projects}
                activeProjectId={activeProjectId}
                onSelectProject={onSelectProject}
                onOpenCreateProject={onOpenCreateProject}
            />
            <div className="flex-1 flex flex-col min-w-0 overflow-hidden">
                <Topbar searchQuery={searchQuery} onSearchChange={onSearchChange} />
                {/*
                  Purpose: tell a demo visitor that this account is shared and will be reset.
                  Data source: user.isDemo from the demo login JSON, kept in localStorage.
                  Downstream: none. Sign-up is the normal register screen after logout.
                */}
                {user?.isDemo && (
                    <div className="px-6 py-2 bg-amber-50 border-b border-amber-200 text-xs text-amber-900 shrink-0">
                        You're in a demo account. Data resets for each visitor. Sign up to create your own projects.
                    </div>
                )}
                <main className="flex-1 min-h-0 overflow-hidden flex flex-col p-6 bg-[#F8F9FA]">
                    {children}
                </main>
            </div>
        </div>
    );
};