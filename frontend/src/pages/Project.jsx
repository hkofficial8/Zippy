// src/pages/Dashboard.jsx
import { useState, useEffect, useCallback } from 'react';
import { Layout } from '../components/layout/Layout.jsx';
import { Board } from '../components/Kanban/Board.jsx';
import { LoadError } from '../components/Kanban/BoardSkeleton.jsx';
import { TaskModal } from '../components/modals/TaskModal.jsx';
import { ProjectModal } from '../components/modals/ProjectModal.jsx';
import { MembersModal } from '../components/modals/MembersModal.jsx';
import { fetchWithAuth } from '../services/api.js';
import { notify } from '../notify.js';
import { useParams, useNavigate } from 'react-router-dom';

export const Project = () => {
    const { projectId } = useParams();
    const navigate = useNavigate();
    const [projects, setProjects] = useState([]);
    const [searchQuery, setSearchQuery] = useState('');

    const [isTaskModalOpen, setIsTaskModalOpen] = useState(false);
    const [isProjectModalOpen, setIsProjectModalOpen] = useState(false);
    const [isMembersModalOpen, setIsMembersModalOpen] = useState(false);
    // null = create mode. A project object = the same modal prefills and PUTs that project.
    const [editingProject, setEditingProject] = useState(null);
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

    const activeProject = projects.find((p) => String(p._id) === String(projectId)) || null;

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

    const handleSelectProject = (nextProjectId) => {
        // Drop leftover create/edit payloads so they cannot land on the next project.
        setCreatedTask(null);
        setUpdatedTask(null);
        setEditingTask(null);
        setIsTaskModalOpen(false);
        setIsProjectModalOpen(false);
        setIsMembersModalOpen(false);
        setEditingProject(null);
        navigate(`/project/${nextProjectId}`);
    };

    const handleProjectCreated = (newProject) => {
        setCreatedTask(null);
        setUpdatedTask(null);
        setEditingTask(null);
        setIsTaskModalOpen(false);
        setIsProjectModalOpen(false);
        setEditingProject(null);
        setProjects((prev) => [...prev, newProject]);
        navigate(`/project/${newProject._id}`);
    };

    const handleTaskCreated = (newTask) => {
        setCreatedTask(newTask);
    };

    const handleTaskUpdated = (task) => {
        setUpdatedTask(task);
    };

    // Purpose: store the project returned after the owner saves the edit form.
    // Data source: populated project from PUT /api/projects/:id.
    // Downstream: the board title and assignee dropdown use the new name and members.
    const handleProjectUpdated = (updatedProject) => {
        setProjects((prev) => prev.map((project) => (
            String(project._id) === String(updatedProject._id) ? updatedProject : project
        )));
    };

    const handleCreatedTaskConsumed = useCallback(() => {
        setCreatedTask(null);
    }, []);

    const handleUpdatedTaskConsumed = useCallback(() => {
        setUpdatedTask(null);
    }, []);

    // Purpose: one assignee option per person on this project.
    // Data source: activeProject.members[].user from GET /projects. Owner and member are both included.
    // Downstream: TaskModal assignee select uses this list.
    const assigneeOptions = [];
    const seenPeople = {};
    if (activeProject) {
        for (const member of activeProject.members || []) {
            const person = member.user;
            if (!person || !person.name || !person._id) continue;
            const id = String(person._id);
            if (seenPeople[id]) continue;
            seenPeople[id] = true;
            assigneeOptions.push({ _id: id, name: person.name });
        }
    }

    // Purpose: drop a deleted project from the sidebar and leave its board.
    // Data source: the id returned after DELETE /projects/:id.
    // Downstream: navigate to the dashboard. Other projects stay in the list.
    const handleProjectDeleted = (deletedId) => {
        setIsProjectModalOpen(false);
        setIsMembersModalOpen(false);
        setEditingProject(null);
        setProjects((prev) => prev.filter((project) => String(project._id) !== String(deletedId)));
        navigate('/dashboard');
    };

    return (
        <Layout
            projects={projects}
            activeProjectId={projectId}
            onSelectProject={handleSelectProject}
            onOpenCreateProject={() => {
                setEditingProject(null);
                setIsProjectModalOpen(true);
            }}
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
                    key={projectId || 'empty'}
                    activeProject={activeProject}
                    projectsLoading={projectsLoading}
                    searchQuery={searchQuery}
                    onOpenTaskModal={handleOpenTaskModal}
                    createdTask={createdTask}
                    onCreatedTaskConsumed={handleCreatedTaskConsumed}
                    updatedTask={updatedTask}
                    onUpdatedTaskConsumed={handleUpdatedTaskConsumed}
                    onEditTask={handleEditTask}
                    onOpenEditProject={() => {
                        setEditingProject(activeProject);
                        setIsProjectModalOpen(true);
                    }}
                    onOpenMembers={() => setIsMembersModalOpen(true)}
                />
            )}

            <TaskModal
                isOpen={isTaskModalOpen}
                onClose={handleCloseTaskModal}
                activeProjectId={projectId}
                defaultStatus={taskDefaultStatus}
                editingTask={editingTask}
                onTaskCreated={handleTaskCreated}
                onTaskUpdated={handleTaskUpdated}
                members={assigneeOptions}
            />

            <ProjectModal
                isOpen={isProjectModalOpen}
                onClose={() => {
                    setIsProjectModalOpen(false);
                    setEditingProject(null);
                }}
                onProjectCreated={handleProjectCreated}
                editingProject={editingProject}
                onProjectUpdated={handleProjectUpdated}
                onProjectDeleted={handleProjectDeleted}
            />

            <MembersModal
                isOpen={isMembersModalOpen}
                onClose={() => setIsMembersModalOpen(false)}
                project={activeProject}
                onProjectUpdated={handleProjectUpdated}
            />
        </Layout>
    );
};
