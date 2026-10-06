import crypto from 'crypto';
import bcrypt from 'bcryptjs';
import User from '../models/User.js';
import Project from '../models/Project.js';
import Task from '../models/Task.js';

// The button signs into this account. It is a member, not the owner, of the demo projects.
export const DEMO_MEMBER_EMAIL = 'demo@example.com';

// Owns the demo projects so the visitor cannot rename or delete them. Never issued a JWT.
export const DEMO_OWNER_EMAIL = 'demo-owner@example.com';

// assignee is 'member', 'owner', or omitted. Both users are on the project, so the assignee check passes.
const DEMO_PROJECTS = [
    {
        name: 'Mobile app launch',
        description: 'Ship the next store release.',
        tasks: [
            { title: 'Draft onboarding copy', description: 'Three screens: welcome, permissions, and first project.', status: 'todo', priority: 'high', assignee: 'member', dueInDays: 2 },
            { title: 'Fix login error on Android', description: 'The button stays disabled after a wrong password.', status: 'in-progress', priority: 'high', assignee: 'member', dueInDays: 1 },
            { title: 'Design the empty-state illustration', description: 'Show this when a new project has no tickets.', status: 'todo', priority: 'medium', assignee: 'owner', dueInDays: 5 },
            { title: 'Add push notification settings', description: 'Let the user turn off mentions and due-date reminders.', status: 'in-progress', priority: 'medium', assignee: 'member', dueInDays: 4 },
            { title: 'Write the release notes', description: 'Cover drag-and-drop and the priority filter.', status: 'todo', priority: 'low', assignee: 'owner' },
            { title: 'QA the signup flow', description: 'Checked name, email, and the six-character password.', status: 'done', priority: 'high', assignee: 'member' },
            { title: 'Update the store screenshots', description: 'Replace the old board with the three-column layout.', status: 'done', priority: 'low', assignee: 'owner' },
        ],
    },
    {
        name: 'Support inbox',
        description: 'Keep the weekly support queue moving.',
        tasks: [
            { title: 'Tag the billing tickets', description: 'Mark refunds so they are easy to filter.', status: 'todo', priority: 'medium', assignee: 'member', dueInDays: 1 },
            { title: 'Reply to the password-reset thread', description: 'The link in the email expired before they opened it.', status: 'in-progress', priority: 'high', assignee: 'member', dueInDays: 0 },
            { title: 'Close the duplicate reports', description: 'Three tickets describe the same failed upload.', status: 'done', priority: 'low', assignee: 'owner' },
            { title: 'Document the refund policy', description: 'One short page the team can paste into replies.', status: 'todo', priority: 'medium', assignee: 'owner', dueInDays: 6 },
            { title: 'Escalate Friday\'s outage', description: 'The board was unreachable for about twenty minutes.', status: 'in-progress', priority: 'high', assignee: 'member', dueInDays: 1 },
            { title: 'Archive the resolved chats', description: 'Move last week\'s closed threads out of the queue.', status: 'done', priority: 'low', assignee: 'member' },
            { title: 'Add a canned reply for shipping delays', description: 'Use it when a tracking number has not moved in three days.', status: 'todo', priority: 'medium', assignee: 'owner' },
            { title: 'Review the weekend backlog', description: 'Anything still in Todo from Saturday needs an owner.', status: 'todo', priority: 'high', assignee: 'member', dueInDays: 2 },
        ],
    },
];

// One reset at a time in this process. The next click waits, then runs, even if the previous one threw.
let resetQueue = Promise.resolve();

// Purpose: tell register to refuse the two seed emails.
// Data source: the email string, already lowercased by the caller.
// Downstream: registerUser returns 400 before User.create.
export const isReservedDemoEmail = (email) => {
    return email === DEMO_MEMBER_EMAIL || email === DEMO_OWNER_EMAIL;
};

// Purpose: turn a day offset into a due date for a seed task.
// Data source: dueInDays on a DEMO_PROJECTS task. No database read.
// Downstream: Task.insertMany stores the Date, or leaves dueDate off when the offset is missing.
const dueDateFromOffset = (dueInDays) => {
    if (dueInDays === undefined) return undefined;
    return new Date(Date.now() + dueInDays * 24 * 60 * 60 * 1000);
};

// Purpose: find a seed account, or create it with a password nobody can type.
// Data source: User collection, looked up by email. crypto.randomBytes is the password source on create.
// Downstream: resetDemoDataNow. A real account on that email throws; this function does not overwrite it.
const ensureDemoUser = async ({ email, name }) => {
    const existing = await User.findOne({ email });
    if (existing) {
        if (!existing.isDemo) {
            const error = new Error('Demo email is already used by a real account');
            error.status = 409;
            throw error;
        }
        return existing;
    }

    const salt = await bcrypt.genSalt(10);
    const hashedPassword = await bcrypt.hash(crypto.randomBytes(32).toString('hex'), salt);

    return User.create({
        name,
        email,
        password: hashedPassword,
        isDemo: true,
    });
};

// Purpose: delete the previous demo projects and write the seed again.
// Data source: DEMO_PROJECTS in this file. User, Project, and Task collections.
// Downstream: demoLogin signs a JWT for the member account this returns.
const resetDemoDataNow = async () => {
    const owner = await ensureDemoUser({ email: DEMO_OWNER_EMAIL, name: 'Demo Owner' });
    const member = await ensureDemoUser({ email: DEMO_MEMBER_EMAIL, name: 'Demo User' });

    // Only projects these two accounts own. A project they were merely added to stays.
    const owned = await Project.find({
        members: {
            $elemMatch: {
                user: { $in: [owner._id, member._id] },
                role: 'owner',
            },
        },
    }).select('_id');

    const projectIds = owned.map((project) => project._id);
    if (projectIds.length > 0) {
        await Task.deleteMany({ project: { $in: projectIds } });
        await Project.deleteMany({ _id: { $in: projectIds } });
    }

    const assigneeId = {
        owner: owner._id,
        member: member._id,
    };

    for (const spec of DEMO_PROJECTS) {
        const project = await Project.create({
            name: spec.name,
            description: spec.description,
            members: [
                { user: owner._id, role: 'owner' },
                { user: member._id, role: 'member' },
            ],
        });

        await Task.insertMany(spec.tasks.map((task) => ({
            title: task.title,
            description: task.description,
            status: task.status,
            priority: task.priority,
            project: project._id,
            assignee: task.assignee ? assigneeId[task.assignee] : null,
            dueDate: dueDateFromOffset(task.dueInDays),
        })));
    }

    return { demoUser: member };
};

// Purpose: run resetDemoDataNow one click at a time.
// Data source: the module-level resetQueue. No database read of its own.
// Downstream: demoLogin awaits this. A failed reset does not block the next click.
export const resetDemoData = () => {
    const run = resetQueue.then(() => resetDemoDataNow());
    resetQueue = run.then(() => undefined, () => undefined);
    return run;
};
