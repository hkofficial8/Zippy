import { Sidebar } from './Sidebar.jsx';
import { Topbar } from './Topbar.jsx';

export const Layout = ({
    children,
    projects,
    activeProjectId,
    onSelectProject,
    onOpenCreateProject,
    searchQuery,
    onSearchChange
}) => {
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
                <main className="flex-1 min-h-0 overflow-hidden flex flex-col p-6 bg-[#F8F9FA]">
                    {children}
                </main>
            </div>
        </div>
    );
};