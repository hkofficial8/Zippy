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
