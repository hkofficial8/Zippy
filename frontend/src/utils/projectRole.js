// Purpose: read this user's role off one project.
// Data source: project.members from GET /projects. userId is the logged-in user.
// Downstream: Board shows Edit only for the owner. MembersModal shows add, remove, and transfer only for the owner.
export const roleOnProject = (project, userId) => {
    if (!project || !userId) return null;

    const id = String(userId);
    for (const member of project.members || []) {
        const memberId = String(member.user?._id || member.user || '');
        if (memberId === id) return member.role;
    }

    return null;
};
