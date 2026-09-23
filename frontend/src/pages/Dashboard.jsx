// src/pages/Dashboard.jsx
import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { Layout } from '../components/layout/Layout.jsx';
import { ProjectModal } from '../components/modals/ProjectModal.jsx';
import { fetchWithAuth } from '../services/api.js';
import { notify } from '../notify.js';

// Purpose: home screen after login, with the same sidebar as the board.
// Data source: GET /projects, used only to fill the sidebar list.
// Downstream: a project click navigates to /project/:projectId.
export const Dashboard = () => {
    const navigate = useNavigate();
    const [projects, setProjects] = useState([]);
    const [searchQuery, setSearchQuery] = useState('');
    const [isProjectModalOpen, setIsProjectModalOpen] = useState(false);

    useEffect(() => {
        const controller = new AbortController();

        const loadProjects = async () => {
            try {
                const data = await fetchWithAuth('/projects', { signal: controller.signal });
                setProjects(data);
            } catch (err) {
                if (err.name === 'AbortError') return;
                notify.error('Could not load projects.');
            }
        };

        loadProjects();
        return () => controller.abort();
    }, []);

    // Purpose: open the board for the project clicked in the sidebar.
    // Data source: the project id passed up from Sidebar.
    // Downstream: navigates to /project/:projectId.
    const handleSelectProject = (nextProjectId) => {
        navigate(`/project/${nextProjectId}`);
    };

    // Purpose: add a project the user just created and open its board.
    // Data source: the document returned by POST /projects.
    // Downstream: sidebar list plus navigation to /project/:projectId.
    const handleProjectCreated = (newProject) => {
        setProjects((prev) => [...prev, newProject]);
        navigate(`/project/${newProject._id}`);
    };

    return (
        <Layout
            projects={projects}
            activeProjectId={null}
            onSelectProject={handleSelectProject}
            onOpenCreateProject={() => setIsProjectModalOpen(true)}
            searchQuery={searchQuery}
            onSearchChange={setSearchQuery}
        >
            <div className="h-full flex items-center justify-center">
                <h1 className="text-2xl font-semibold text-slate-800">This is the dashboard</h1>
            </div>

            <ProjectModal
                isOpen={isProjectModalOpen}
                onClose={() => setIsProjectModalOpen(false)}
                onProjectCreated={handleProjectCreated}
            />
        </Layout>
    );
};
