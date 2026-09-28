// src/pages/Dashboard.jsx
import { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Layout } from '../components/layout/Layout.jsx';
import { ProjectModal } from '../components/modals/ProjectModal.jsx';
import { TaskCardBody, statusLabelFor } from '../components/Kanban/TaskCard.jsx';
import { fetchWithAuth } from '../services/api.js';
import { notify } from '../notify.js';

// Purpose: home screen after login. Lists tasks assigned to the logged-in user.
// Data source: GET /projects for the sidebar, GET /tasks/assigned/me for the list.
// Downstream: a card click goes to /project/:projectId, where the task can be edited.
export const Dashboard = () => {
    const navigate = useNavigate();
    const [projects, setProjects] = useState([]);
    const [tasks, setTasks] = useState([]);
    const [tasksLoading, setTasksLoading] = useState(true);
    const [tasksError, setTasksError] = useState(false);
    const [tasksRetryKey, setTasksRetryKey] = useState(0);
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

    useEffect(() => {
        const controller = new AbortController();

        const loadAssignedTasks = async () => {
            setTasksLoading(true);
            setTasksError(false);
            try {
                const data = await fetchWithAuth('/tasks/assigned/me', { signal: controller.signal });
                setTasks(data);
            } catch (err) {
                if (err.name === 'AbortError') return;
                setTasksError(true);
                notify.error('Could not load your tasks.');
            } finally {
                if (!controller.signal.aborted) setTasksLoading(false);
            }
        };

        loadAssignedTasks();
        return () => controller.abort();
    }, [tasksRetryKey]);

    const handleSelectProject = (nextProjectId) => {
        navigate(`/project/${nextProjectId}`);
    };

    const handleProjectCreated = (newProject) => {
        setProjects((prev) => [...prev, newProject]);
        navigate(`/project/${newProject._id}`);
    };

    const query = searchQuery.trim().toLowerCase();
    const visibleTasks = tasks.filter((task) => {
        if (!query) return true;
        const title = task.title ? task.title.toLowerCase() : '';
        const description = task.description ? task.description.toLowerCase() : '';
        return title.includes(query) || description.includes(query);
    });

    const renderTasks = () => {
        if (tasksLoading) {
            return (
                <p className="text-sm text-slate-400 font-medium">Loading your tasks...</p>
            );
        }

        if (tasksError) {
            return (
                <div className="text-center">
                    <p className="text-sm text-slate-500 mb-3">Could not load your tasks.</p>
                    <button
                        type="button"
                        onClick={() => setTasksRetryKey((key) => key + 1)}
                        className="px-3 py-1.5 text-xs font-semibold text-white bg-purple-600 hover:bg-purple-700 rounded-lg"
                    >
                        Retry
                    </button>
                </div>
            );
        }

        if (visibleTasks.length === 0) {
            return (
                <p className="text-sm text-slate-400 font-medium">
                    {query ? 'No assigned tasks match that search.' : 'No tasks assigned to you.'}
                </p>
            );
        }

        return (
            <div className="max-w-xl w-full space-y-3">
                {visibleTasks.map((task) => {
                    const projectId = task.project?._id || task.project;
                    const projectName = task.project?.name || 'Project';
                    const statusText = (
                        <span className="text-[11px] font-semibold text-slate-600 bg-slate-100 px-2 py-1 rounded-md">
                            {statusLabelFor(task.status)}
                        </span>
                    );

                    if (!projectId) {
                        return (
                            <TaskCardBody
                                key={task._id}
                                task={task}
                                projectName={projectName}
                                footerStatus={statusText}
                                className="bg-white/80 border border-slate-200/60 rounded-md p-3.5"
                            />
                        );
                    }

                    return (
                        <Link
                            key={task._id}
                            to={`/project/${projectId}`}
                            className="block"
                        >
                            <TaskCardBody
                                task={task}
                                projectName={projectName}
                                footerStatus={statusText}
                                className="bg-white/80 border border-slate-200/60 rounded-md p-3.5 hover:border-purple-200 transition-colors"
                            />
                        </Link>
                    );
                })}
            </div>
        );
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
            <div className="h-full min-h-0 overflow-y-auto">
                <h1 className="text-xl font-semibold text-slate-800 mb-5">Assigned to you</h1>
                {renderTasks()}
            </div>

            <ProjectModal
                isOpen={isProjectModalOpen}
                onClose={() => setIsProjectModalOpen(false)}
                onProjectCreated={handleProjectCreated}
            />
        </Layout>
    );
};
