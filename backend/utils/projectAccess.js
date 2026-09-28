import mongoose from 'mongoose';
import Project from '../models/Project.js';
import User from '../models/User.js';

// Purpose: load one project and decide if this user may touch it.
// Data source: Project collection, looked up by id. The user id comes from the JWT (req.user._id).
// Downstream: task and member controllers. They send the error status, or keep going with the document.
export const loadProjectForMember = async (projectId, userId) => {
    if (!projectId || !mongoose.Types.ObjectId.isValid(projectId)) {
        return { error: { status: 404, message: 'Project not found' } };
    }

    const project = await Project.findById(projectId);
    if (!project) {
        return { error: { status: 404, message: 'Project not found' } };
    }

    const userIdString = String(userId);
    const isOwner = String(project.owner) === userIdString;

    let isMember = false;
    for (const memberId of project.members) {
        if (String(memberId) === userIdString) {
            isMember = true;
            break;
        }
    }

    if (!isOwner && !isMember) {
        return { error: { status: 403, message: 'Not a member of this project' } };
    }

    return { project };
};

// Purpose: accept an assignee only when that user is the owner or a member.
// Data source: the assignee field on the request body, and the project document already loaded.
// Downstream: Task.create and Task.findByIdAndUpdate. Empty means unassigned (null).
export const normalizeAssignee = (assignee, project) => {
    if (assignee === undefined || assignee === null || assignee === '') {
        return { assignee: null };
    }

    const assigneeId = String(assignee);
    if (!mongoose.Types.ObjectId.isValid(assigneeId)) {
        return { error: { status: 400, message: 'Assignee must be a member of this project' } };
    }

    const ownerId = String(project.owner);
    if (assigneeId === ownerId) {
        return { assignee: assigneeId };
    }

    for (const memberId of project.members) {
        if (String(memberId) === assigneeId) {
            return { assignee: assigneeId };
        }
    }

    return { error: { status: 400, message: 'Assignee must be a member of this project' } };
};

// Purpose: build the member list for a project, always keeping the owner.
// Data source: memberIds from the request body, owner id from the logged-in user or the project.
// Downstream: Project.create and the owner-only members update. Unknown ids are a 400.
export const resolveMemberIds = async (memberIds, ownerId) => {
    const owner = String(ownerId);
    const requested = Array.isArray(memberIds) ? memberIds : [];
    const uniqueIds = [owner];

    for (const rawId of requested) {
        const id = String(rawId || '');
        if (!id || id === owner) {
            continue;
        }
        if (uniqueIds.includes(id)) {
            continue;
        }
        if (!mongoose.Types.ObjectId.isValid(id)) {
            return { error: { status: 400, message: 'One or more users were not found' } };
        }
        uniqueIds.push(id);
    }

    const extraIds = uniqueIds.filter((id) => id !== owner);
    if (extraIds.length === 0) {
        return { memberIds: uniqueIds };
    }

    const foundUsers = await User.find({ _id: { $in: extraIds } }).select('_id');
    if (foundUsers.length !== extraIds.length) {
        return { error: { status: 400, message: 'One or more users were not found' } };
    }

    return { memberIds: uniqueIds };
};
