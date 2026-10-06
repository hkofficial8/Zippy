import mongoose from 'mongoose';

const ProjectSchema = new mongoose.Schema({
    name: {
        type: String,
        required: true,
        trim: true
    },
    description: {
        type: String,
        trim: true
    },
    // One of the sidebar swatches. Missing values on older projects read as slate in the client.
    color: {
        type: String,
        enum: ['slate', 'red', 'orange', 'amber', 'green', 'blue', 'purple', 'pink'],
        default: 'slate'
    },
    // Role lives on the membership. The same user can own one project and only belong to another.
    members: [{
        user: {
            type: mongoose.Schema.Types.ObjectId,
            ref: 'User',
            required: true
        },
        role: {
            type: String,
            enum: ['owner', 'member'],
            required: true
        }
    }]
}, { timestamps: true });

const Project = mongoose.model('Project', ProjectSchema);
export default Project;
