// src/pages/Dashboard.jsx
import { useState, useEffect } from 'react';
import { Layout } from '../components/layout/Layout.jsx';
import { Board } from '../components/kanban/Board.jsx';
import { TaskModal } from '../components/modals/TaskModal.jsx';
import { ProjectModal } from '../components/modals/ProjectModal.jsx';
import { fetchWithAuth } from '../services/api.js';

export const Dashboard = () => {
    const [projects, setProjects] = useState([]);
    const [activeProjectId, setActiveProjectId] = useState(null);
    const [searchQuery, setSearchQuery] = useState('');

    // Modal states
    const [isTaskModalOpen, setIsTaskModalOpen] = useState(false);
    const [isProjectModalOpen, setIsProjectModalOpen] = useState(false);
    const [taskDefaultStatus, setTaskDefaultStatus] = useState('todo');

    const [refreshTrigger, setRefreshTrigger] = useState(0);

    // Load user projects on initial render
    useEffect(() => {
        const loadProjects = async () => {
            try {
                const data = await fetchWithAuth('/projects');
                setProjects(data);
                if (data.length > 0) {
                    setActiveProjectId(data[0]._id);
                }
            } catch (err) {
                console.error('Failed to load projects:', err.message);
            }
        };

        loadProjects();
    }, []);

    const activeProject = projects.find((p) => p._id === activeProjectId);

    const handleOpenTaskModal = (status = 'todo') => {
        setTaskDefaultStatus(status);
        setIsTaskModalOpen(true);
    };

    const handleProjectCreated = (newProject) => {
        setProjects((prev) => [...prev, newProject]);
        setActiveProjectId(newProject._id);
    };

    const handleTaskCreated = () => {
        setRefreshTrigger((prev) => prev + 1);
    };

    return (
        <Layout
            projects={projects}
            activeProjectId={activeProjectId}
            onSelectProject={setActiveProjectId}
            onOpenCreateProject={() => setIsProjectModalOpen(true)}
            searchQuery={searchQuery}
            onSearchChange={setSearchQuery}
        >
            <Board
                activeProject={activeProject}
                searchQuery={searchQuery}
                onOpenTaskModal={handleOpenTaskModal}
                refreshTrigger={refreshTrigger}
            />

            <TaskModal
                isOpen={isTaskModalOpen}
                onClose={() => setIsTaskModalOpen(false)}
                activeProjectId={activeProjectId}
                defaultStatus={taskDefaultStatus}
                onTaskCreated={handleTaskCreated}
            />

            <ProjectModal
                isOpen={isProjectModalOpen}
                onClose={() => setIsProjectModalOpen(false)}
                onProjectCreated={handleProjectCreated}
            />
        </Layout>
    );
};