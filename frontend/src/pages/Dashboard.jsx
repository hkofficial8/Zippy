// src/pages/Dashboard.jsx
import { useState, useEffect, useCallback } from 'react';
import { Layout } from '../components/layout/Layout.jsx';
import { Board } from '../components/kanban/Board.jsx';
import { LoadError } from '../components/kanban/BoardSkeleton.jsx';
import { TaskModal } from '../components/modals/TaskModal.jsx';
import { ProjectModal } from '../components/modals/ProjectModal.jsx';
import { fetchWithAuth } from '../services/api.js';
import { notify } from '../notify.js';

export const Dashboard = () => {
    const [projects, setProjects] = useState([]);
    const [activeProjectId, setActiveProjectId] = useState(null);
    const [searchQuery, setSearchQuery] = useState('');

    const [isTaskModalOpen, setIsTaskModalOpen] = useState(false);
    const [isProjectModalOpen, setIsProjectModalOpen] = useState(false);
    const [taskDefaultStatus, setTaskDefaultStatus] = useState('todo');
    // null = create mode. A task object = the modal prefills and PUTs that card.
    const [editingTask, setEditingTask] = useState(null);
    // Board replaces this one card locally so edit does not trigger a full GET.
    const [updatedTask, setUpdatedTask] = useState(null);

    const [projectsLoading, setProjectsLoading] = useState(true);
    const [projectsError, setProjectsError] = useState(false);
    const [projectsRetryKey, setProjectsRetryKey] = useState(0);
    // Append-on-create: Board inserts this locally so create does not trigger a full GET skeleton.
    const [createdTask, setCreatedTask] = useState(null);

    useEffect(() => {
        const controller = new AbortController();

        const loadProjects = async () => {
            setProjectsLoading(true);
            setProjectsError(false);
            try {
                const data = await fetchWithAuth('/projects', { signal: controller.signal });
                setProjects(data);
                if (data.length > 0) {
                    setActiveProjectId((current) => current ?? data[0]._id);
                }
            } catch (err) {
                // Aborted fetches are not failures — the next effect owns loading state.
                if (err.name === 'AbortError') return;
                setProjectsError(true);
                notify.error('Could not load projects.');
            } finally {
                if (!controller.signal.aborted) setProjectsLoading(false);
            }
        };

        loadProjects();
        return () => controller.abort();
    }, [projectsRetryKey]);

    const activeProject = projects.find((p) => p._id === activeProjectId);

    const handleOpenTaskModal = (status = 'todo') => {
        setEditingTask(null);
        setTaskDefaultStatus(status);
        setIsTaskModalOpen(true);
    };

    // Purpose: switch the shared modal into edit mode for one card.
    // Data source: the task object bubbled up from TaskCard.
    // Downstream: TaskModal prefills its fields from editingTask.
    const handleEditTask = (task) => {
        setEditingTask(task);
        setIsTaskModalOpen(true);
    };

    const handleCloseTaskModal = () => {
        setIsTaskModalOpen(false);
        setEditingTask(null);
    };

    const handleSelectProject = (projectId) => {
        // Drop leftover create/edit payloads so they cannot land on the next project.
        setCreatedTask(null);
        setUpdatedTask(null);
        setEditingTask(null);
        setIsTaskModalOpen(false);
        setActiveProjectId(projectId);
    };

    const handleProjectCreated = (newProject) => {
        setCreatedTask(null);
        setUpdatedTask(null);
        setEditingTask(null);
        setIsTaskModalOpen(false);
        setProjects((prev) => [...prev, newProject]);
        setActiveProjectId(newProject._id);
    };

    const handleTaskCreated = (newTask) => {
        setCreatedTask(newTask);
    };

    const handleTaskUpdated = (task) => {
        setUpdatedTask(task);
    };

    const handleCreatedTaskConsumed = useCallback(() => {
        setCreatedTask(null);
    }, []);

    const handleUpdatedTaskConsumed = useCallback(() => {
        setUpdatedTask(null);
    }, []);

    return (
        <Layout
            projects={projects}
            activeProjectId={activeProjectId}
            onSelectProject={handleSelectProject}
            onOpenCreateProject={() => setIsProjectModalOpen(true)}
            searchQuery={searchQuery}
            onSearchChange={setSearchQuery}
        >
            {projectsError && !projectsLoading ? (
                <LoadError
                    message="Could not load projects."
                    onRetry={() => setProjectsRetryKey((key) => key + 1)}
                />
            ) : (
                <Board
                    key={activeProjectId || 'empty'}
                    activeProject={activeProject}
                    projectsLoading={projectsLoading}
                    searchQuery={searchQuery}
                    onOpenTaskModal={handleOpenTaskModal}
                    createdTask={createdTask}
                    onCreatedTaskConsumed={handleCreatedTaskConsumed}
                    updatedTask={updatedTask}
                    onUpdatedTaskConsumed={handleUpdatedTaskConsumed}
                    onEditTask={handleEditTask}
                />
            )}

            <TaskModal
                isOpen={isTaskModalOpen}
                onClose={handleCloseTaskModal}
                activeProjectId={activeProjectId}
                defaultStatus={taskDefaultStatus}
                editingTask={editingTask}
                onTaskCreated={handleTaskCreated}
                onTaskUpdated={handleTaskUpdated}
            />

            <ProjectModal
                isOpen={isProjectModalOpen}
                onClose={() => setIsProjectModalOpen(false)}
                onProjectCreated={handleProjectCreated}
            />
        </Layout>
    );
};
