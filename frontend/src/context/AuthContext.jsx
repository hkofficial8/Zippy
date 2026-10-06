import { createContext, useState, useEffect, useContext } from "react";
import { authService } from "../services/authservice";

export const AuthContext = createContext(null);
export const useAuth = () => useContext(AuthContext);

// Purpose: keep the JWT in one localStorage key and the profile in another.
// Data source: the login, register, or change-password JSON body.
// Downstream: setUser, plus the storage event that reloads other tabs.
const persistSession = (data, setUser) => {
    const profile = { _id: data._id, name: data.name, email: data.email, isDemo: Boolean(data.isDemo) };
    localStorage.setItem('token', data.token);
    localStorage.setItem('jira_user', JSON.stringify(profile));
    setUser(profile);
};

export const AuthProvider = ({ children }) => {
    const [user, setUser] = useState(null);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        const storedUser = localStorage.getItem('jira_user');
        if (storedUser) {
            try {
                const parsed = JSON.parse(storedUser);
                const profile = { _id: parsed._id, name: parsed.name, email: parsed.email, isDemo: Boolean(parsed.isDemo) };
                // Older sessions stored the JWT inside this JSON. Drop that copy on startup.
                if (parsed.token) {
                    localStorage.setItem('jira_user', JSON.stringify(profile));
                }
                setUser(profile);
            } catch {
                localStorage.removeItem('jira_user');
                localStorage.removeItem('token');
            }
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

    // Purpose: sign in and keep the profile in memory.
    // Data source: email and password from the login form, via POST /api/auth/login.
    // Downstream: persistSession. App.jsx renders the dashboard once user is set.
    const login = async (Credentials) => {
        const data = await authService.login(Credentials);
        persistSession(data, setUser);
        return data;
    };

    // Purpose: create an account and sign that user in.
    // Data source: name, email, and password from the register form, via POST /api/auth/register.
    // Downstream: persistSession. App.jsx renders the dashboard once user is set.
    const register = async (userData) => {
        const data = await authService.register(userData);
        persistSession(data, setUser);
        return data;
    };

    // Purpose: open the shared demo and keep that profile in memory.
    // Data source: POST /api/auth/demo. The body has no email or password.
    // Downstream: persistSession. App.jsx renders the dashboard once user is set.
    const loginDemo = async () => {
        const data = await authService.demoLogin();
        persistSession(data, setUser);
        return data;
    };

    // Purpose: replace the password and stay signed in with the new token.
    // Data source: the change-password modal. The current JWT is read from localStorage.
    // Downstream: persistSession writes the new token. Other tabs reload from the storage event.
    const changePassword = async (passwords) => {
        const token = localStorage.getItem('token');
        const data = await authService.changePassword(passwords, token);
        persistSession(data, setUser);
        return data;
    };

    // Purpose: invalidate this JWT on the server, then drop the local session.
    // Data source: the token in localStorage, sent to POST /api/auth/logout.
    // Downstream: setUser(null). App.jsx shows the login screen. Other tabs reload.
    const logout = async () => {
        const token = localStorage.getItem('token');
        if (token) {
            try {
                await authService.logout(token);
            } catch (error) {
                // The screen still logs out. A failed call leaves the old token valid until it expires.
                console.error(error);
            }
        }
        localStorage.removeItem('token');
        localStorage.removeItem('jira_user');
        setUser(null);
    };

    return (
        <AuthContext.Provider value={{ user, loading, login, register, loginDemo, logout, changePassword }}>
            {!loading && children}
        </AuthContext.Provider>
    )
}
