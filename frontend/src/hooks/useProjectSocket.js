import { useEffect, useRef } from 'react';
import { io } from 'socket.io-client';

// Purpose: Socket.IO origin. Same host as fetchWithAuth, with no /api suffix.
// Data source: VITE_API_URL from frontend/.env locally, or the Vercel env in a production build.
// Downstream: io() opens the socket; the server listens on the root, not under /api.
const SOCKET_URL = import.meta.env.VITE_API_URL;
if (!SOCKET_URL) {
    console.error("VITE_API_URL is not set");
}

// Purpose: keep this board in one project's Socket.IO room and forward the three task events.
// Data source: JWT from localStorage (`token`). Events come from the room `project:<projectId>`.
// Downstream: the handlers Board passes in. They call setTasks. onResync refetches the list.
// One connection per mounted board. Cleanup disconnects so a project switch does not leak listeners.
export function useProjectSocket(projectId, handlers) {
    // Board passes new handler functions every render. Putting them in the effect deps would
    // disconnect and reconnect on every setState, including the resync itself.
    const handlersRef = useRef(handlers);
    handlersRef.current = handlers;

    useEffect(() => {
        if (!projectId) return undefined;

        const token = localStorage.getItem('token');
        if (!token) return undefined;

        const socket = io(SOCKET_URL, {
            auth: { token },
        });

        // Runs on the first connect and again after a drop. The server forgets rooms when the
        // socket dies, so we join again, then refetch anything that happened while we were gone.
        const handleConnect = () => {
            socket.emit('project:join', String(projectId));
            handlersRef.current.onResync?.();
        };

        // The creator also receives task:created. Board skips the id it already inserted from POST.
        const handleCreated = (task) => {
            handlersRef.current.onTaskCreated?.(task);
        };

        // Last event applied wins. Board replaces that one task with this payload.
        const handleUpdated = (task) => {
            handlersRef.current.onTaskUpdated?.(task);
        };

        const handleDeleted = (payload) => {
            handlersRef.current.onTaskDeleted?.(payload);
        };

        socket.on('connect', handleConnect);
        socket.on('task:created', handleCreated);
        socket.on('task:updated', handleUpdated);
        socket.on('task:deleted', handleDeleted);

        return () => {
            socket.off('connect', handleConnect);
            socket.off('task:created', handleCreated);
            socket.off('task:updated', handleUpdated);
            socket.off('task:deleted', handleDeleted);
            socket.emit('project:leave', String(projectId));
            // disconnect() stops the automatic reconnect. Without it, an unmounted board
            // would keep reconnecting and call setState after the component is gone.
            socket.disconnect();
        };
    }, [projectId]);
}
