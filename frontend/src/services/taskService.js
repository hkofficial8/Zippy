const API_URL = "http://localhost:5000/api/tasks"

export const taskService = {
    createTask: async (taskData, token) => {
        const response = await fetch(API_URL, {
            method: 'POST',
            headers: {
                'Authorization': `Bearer ${token}`,
                'content-Type': `application/json`
            },
            body: JSON.stringify(taskData)
        })
        const data = await response.json();
        if (!response.ok) throw new Error(data.message || 'Failed to create task')
        return data;
    },

    getTasks: async (projectId, token) => {
        const response = await fetch(`${API_URL}/${projectId}`, {
            method: 'GET',
            headers: {
                'Authorization': `Bearer ${token}`,
                'content-Type': `application/json`
            }
        })
        const data = await response.json();
        if (!response.ok) throw new Error(data.message || 'Failed to fetch tasks')
        return data;
    },

    updateTask: async (taskId, token, newStatus) => {
        const response = await fetch(`${API_URL}/${taskId}`, {
            method: 'PUT',
            headers: {
                'Authorization': `Bearer ${token}`,
                'content-Type': `application/json`
            },
            body: JSON.stringify({ status: newStatus })
        })
        const data = await response.json();
        if (!response.ok) throw new Error(data.message || 'Failed to update task')
        return data;
    },

    createTask: async (taskData, token) => {
        const response = await fetch(API_URL, {
            method: 'POST',
            headers: {
                'Authorization': `Bearer ${token}`,
                'content-Type': `application/json`
            },
            body: JSON.stringify(taskData)
        })
        const data = await response.json();
        if (!response.ok) throw new Error(data.message || 'Failed to create task')
        return data;
    }
}