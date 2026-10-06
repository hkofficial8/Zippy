import mongoose from 'mongoose';
import Project from '../models/Project.js';

// Purpose: load one project and decide if this user may touch it.
// Data source: Project collection, looked up by id. The user id comes from the JWT (req.user._id).
// Downstream: task controllers. They send the error status, or keep going with the document.
// Both owner and member pass. This check is membership, not a role gate.
export const loadProjectForMember = async (projectId, userId) => {
    if (!projectId || !mongoose.Types.ObjectId.isValid(projectId)) {
        return { error: { status: 404, message: 'Project not found' } };
    }

    const project = await Project.findById(projectId);
    if (!project) {
        return { error: { status: 404, message: 'Project not found' } };
    }

    const userIdString = String(userId);
    let isMember = false;
    for (const member of project.members) {
        if (String(member.user) === userIdString) {
            isMember = true;
            break;
        }
    }

    if (!isMember) {
        return { error: { status: 403, message: 'Not a member of this project' } };
    }

    return { project };
};

// Purpose: accept an assignee only when that user is on the project.
// Data source: the assignee field on the request body, and the project document already loaded.
// Downstream: Task.create and Task.findByIdAndUpdate. Empty means unassigned (null).
// Owner and member can both be assigned. Role is not checked here.
export const normalizeAssignee = (assignee, project) => {
    if (assignee === undefined || assignee === null || assignee === '') {
        return { assignee: null };
    }

    const assigneeId = String(assignee);
    if (!mongoose.Types.ObjectId.isValid(assigneeId)) {
        return { error: { status: 400, message: 'Assignee must be a member of this project' } };
    }

    for (const member of project.members) {
        if (String(member.user) === assigneeId) {
            return { assignee: assigneeId };
        }
    }

    return { error: { status: 400, message: 'Assignee must be a member of this project' } };
};
