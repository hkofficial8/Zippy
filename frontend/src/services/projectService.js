const API_URL = "http://localhost:5000/api/projects"

export const projectService = {
    getProjects: async (token) => {
        const response = await fetch(API_URL, {
            method: 'GET',
            headers: {
                'Authorization': `Bearer ${token}`,
                'content-Type': `application/json`

            }
        })
        const data = await response.json();
        if (!response.ok) throw new Error(data.message || 'Failed to fetch projects')
        return data;
    },

    createProject: async (projectData, token) => {
        const response = await fetch(API_URL, {
            method: 'POST',
            headers: {
                'Authorization': `Bearer ${token}`,
                'content-Type': `application/json`
            },
            body: JSON.stringify(projectData)
        })
        const data = await response.json();
        if (!response.ok) throw new Error(data.message || 'Failed to create project')
        return data;
    },

    createProject: async (projectData, token) => {
        const response = await (fetch(API_URL, {
            method: 'POST',
            headers: {
                "Authorization": `Bearer ${token}`,
                "content-Type": `application/json`
            },
            body: JSON.stringify(projectData)
        }))
        const data = await response.json();
        if (!response.ok) throw new Error(data.message || 'Failed to create project');
        return data;
    }



}