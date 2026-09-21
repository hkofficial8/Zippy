const API_BASE_URL = "http://localhost:5000/api";

export const fetchWithAuth = async (endpoint, options = {}) => {
    const token = localStorage.getItem("token");

    const headers = {
        "Content-Type": "application/json",
        ...(token && { Authorization: `Bearer ${token}` }),
        ...options.headers
    }

    const response = await fetch(`${API_BASE_URL}${endpoint}`, {
        // `signal` from options is forwarded here so callers can abort in-flight GETs.
        ...options, headers,
    })
    if (response.status === 401) {
        localStorage.removeItem("token")
        localStorage.removeItem("jira_user")
        window.location.href = "/"
        throw new Error("Unauthorized Acesss , Please logiin in again! :)")
    }

    if (!response.ok) {
        let errorMsg = `API Error : ${response.statusText}`;
        try {
            const errorData = await response.json();
            if (errorData && errorData.message) {
                errorMsg = errorData.message + (errorData.error ? `: ${errorData.error}` : '');
            }
        } catch (e) { }
        throw new Error(errorMsg)
    }
    return response.json()
}


