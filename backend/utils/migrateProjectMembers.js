import mongoose from 'mongoose';
import Project from '../models/Project.js';

// Purpose: rewrite projects that still store a separate owner id into members[].role.
// Data source: the projects collection, read raw so Mongoose does not cast the old id array.
// Downstream: server.js calls this once after connect, before listen. Already-migrated docs are skipped.
export const migrateProjectMembers = async () => {
    const docs = await Project.collection.find({ owner: { $exists: true } }).toArray();

    for (const doc of docs) {
        const ownerId = doc.owner;
        if (!ownerId) {
            await Project.collection.updateOne({ _id: doc._id }, { $unset: { owner: '' } });
            continue;
        }

        const nextMembers = [{ user: ownerId, role: 'owner' }];
        const seen = new Set([String(ownerId)]);
        const oldMembers = Array.isArray(doc.members) ? doc.members : [];

        for (const entry of oldMembers) {
            // A partial write may already have stored { user, role }. Keep the user id only.
            const rawId = entry && entry.user ? entry.user : entry;
            if (!rawId) continue;
            const id = String(rawId);
            if (seen.has(id)) continue;
            if (!mongoose.Types.ObjectId.isValid(id)) continue;
            seen.add(id);
            nextMembers.push({
                user: new mongoose.Types.ObjectId(id),
                role: 'member'
            });
        }

        await Project.collection.updateOne(
            { _id: doc._id },
            { $set: { members: nextMembers }, $unset: { owner: '' } }
        );
    }

    if (docs.length > 0) {
        console.log(`Migrated ${docs.length} project(s) to role membership`);
    }
};
