import express from 'express';
import mongoose from 'mongoose';
import cors from 'cors';
import dotenv from 'dotenv';
import { createServer } from 'http';
import { Server } from 'socket.io';
import authRoutes from './routes/authroute.js';
import projectRoutes from './routes/projectsRoutes.js';
import taskRoutes from './routes/taskRoutes.js';
import userRoutes from './routes/userRoutes.js';
import { migrateProjectMembers } from './utils/migrateProjectMembers.js';
import { loadProjectForMember } from './utils/projectAccess.js';
import { userFromAccessToken } from './middleware/authmiddleware.js';

dotenv.config();

if (!process.env.JWT_SECRET) {
    console.error('JWT_SECRET is not set');
    process.exit(1);
}

const app = express();
const PORT = process.env.PORT || 5000;

app.use(cors({origin: process.env.CLIENT_URL}));
app.use(express.json());
app.use('/api/auth', authRoutes);
app.use('/api/projects', projectRoutes);
app.use('/api/tasks', taskRoutes);
app.use('/api/users', userRoutes);

// Socket.IO attaches to Node's HTTP server. app.listen() would hide that server,
// so controllers could not share the same port and the same process.
const server = createServer(app);

// CLIENT_URL is the Vite origin (http://localhost:5173). The browser blocks the
// handshake if this does not match the page the socket is opened from.
const io = new Server(server, {
    cors: {
        origin: process.env.CLIENT_URL,
        methods: ['GET', 'POST'],
    },
});

// Task controllers emit after a Mongo write. They read this; they do not import Server.
app.set('io', io);

// Purpose: reject the connection unless the handshake carries the same JWT REST uses.
// Data source: socket.handshake.auth.token, sent by useProjectSocket from localStorage.
// Downstream: the connection handler. next(error) never reaches project:join.
io.use(async (socket, next) => {
    try {
        const token = socket.handshake.auth && socket.handshake.auth.token;
        if (!token) {
            return next(new Error('Not authorized, no token'));
        }

        // Same check as protect: signature, expiry, user still exists, tokenVersion matches.
        const user = await userFromAccessToken(token);

        // project:join reads this. The client does not get to claim an id.
        socket.user = user;
        return next();
    } catch (error) {
        console.error('Socket token verification error', error);
        return next(new Error('Not authorized, token invalid'));
    }
});

io.on('connection', (socket) => {
    // Purpose: put this socket in one project's room after the same membership check as the task routes.
    // Data source: projectId from the client. User id is socket.user, set by the JWT middleware above.
    // Downstream: io.to('project:<id>') in the task controllers. A failed check does not join.
    socket.on('project:join', async (projectId) => {
        try {
            const access = await loadProjectForMember(projectId, socket.user._id);
            if (access.error) {
                return;
            }
            await socket.join(`project:${String(projectId)}`);
        } catch (error) {
            console.error('project:join failed', error);
        }
    });

    // Purpose: take this socket out of the room when the board unmounts or the project changes.
    // Data source: projectId from useProjectSocket cleanup.
    // Downstream: later emits to that room skip this socket.
    socket.on('project:leave', async (projectId) => {
        try {
            await socket.leave(`project:${String(projectId)}`);
        } catch (error) {
            console.error('project:leave failed', error);
        }
    });
});

mongoose.connect(process.env.MONGO_URI)
.then(async () => {
    console.log('MongoDB connected successfully!');
    await migrateProjectMembers();
    server.listen(PORT, () => {
        console.log(`Server running on port ${PORT}`);
    });
})
.catch((error) => {
    console.error('MongoDB connection error:', error.message);
});