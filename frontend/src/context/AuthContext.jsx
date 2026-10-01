import { createContext, useState, useEffect, useContext } from "react";
import { authService } from "../services/authservice";

export const AuthContext = createContext(null);
export const useAuth = () => useContext(AuthContext);

export const AuthProvider = ({ children }) => {
    const [user, setUser] = useState(null);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        const storedUser = localStorage.getItem('jira_user');
        if (storedUser) {
            setUser(JSON.parse(storedUser))
        }
        setLoading(false);

        // Purpose: drop this tab's screen when another tab logs in or out.
        // Data source: the window "storage" event for localStorage keys "token" and "jira_user".
        // The browser fires that event only in the other tabs, not in the tab that wrote the value.
        // Downstream: a reload. Startup above reads jira_user again, then Dashboard and Project fetch for that account.
        let reloading = false;
        const onStorage = (event) => {
            if (event.key !== 'token' && event.key !== 'jira_user') return;
            if (reloading) return;
            reloading = true;
            window.location.reload();
        };

        window.addEventListener('storage', onStorage);
        return () => window.removeEventListener('storage', onStorage);
    }, []);

    const login = async (Credentials) => {
        try {
            const data = await authService.login(Credentials);
            localStorage.setItem('token', data.token);
            localStorage.setItem('jira_user', JSON.stringify(data));
            setUser(data);
            return data
        } catch (error) {
            throw error
        }
    }

    const register = async (userData) => {
        try {
            const data = await authService.register(userData)
            localStorage.setItem('token', data.token);
            localStorage.setItem('jira_user', JSON.stringify(data))
            setUser(data)
            return data
        } catch (error) {
            throw error
        }
    }

    const logout = () => {
        localStorage.removeItem('token');
        localStorage.removeItem('jira_user');
        setUser(null);
    }

    return (
        <AuthContext.Provider value={{ user, loading, login, register, logout }}>
            {!loading && children}
        </AuthContext.Provider>
    )
}
