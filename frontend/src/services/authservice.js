// Purpose: prefix for the auth routes. Same origin as fetchWithAuth, then /api/auth.
// Data source: VITE_API_URL from frontend/.env locally, or the Vercel env in a production build.
// Downstream: register, login, demoLogin, changePassword, logout, forgotPassword, and resetPassword.
const API_ORIGIN = import.meta.env.VITE_API_URL;
if (!API_ORIGIN) {
    console.error("VITE_API_URL is not set");
}
const API_URL = `${API_ORIGIN}/api/auth`;

// Purpose: read the JSON body and throw the server's message when the status is not ok.
// Data source: the fetch Response from an auth route.
// Downstream: login, register, demoLogin, changePassword, logout, forgotPassword, and resetPassword either return the body or throw.
const readAuthResponse = async (response, fallback) => {
    const data = await response.json();
    if (!response.ok) throw new Error(data.message || fallback);
    return data;
};

export const authService = {
    // Purpose: create an account.
    // Data source: name, email, and password from the register form.
    // Downstream: AuthContext.register stores the token and the profile.
    register: async (userData) => {
        const response = await fetch(`${API_URL}/register`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(userData),
        });
        return readAuthResponse(response, 'Registration failed');
    },

    // Purpose: sign in with email and password.
    // Data source: the login form.
    // Downstream: AuthContext.login stores the token and the profile.
    login: async (credentials) => {
        const response = await fetch(`${API_URL}/login`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(credentials),
        });
        return readAuthResponse(response, 'Login failed');
    },

    // Purpose: sign in as the shared demo member. The server resets the demo projects first.
    // Data source: no form fields. POST /api/auth/demo.
    // Downstream: AuthContext.loginDemo stores the token and the profile, including isDemo.
    demoLogin: async () => {
        const response = await fetch(`${API_URL}/demo`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({}),
        });
        return readAuthResponse(response, 'Could not open the demo');
    },

    // Purpose: replace the password and receive a new JWT. Uses fetch, not fetchWithAuth,
    // because a wrong current password is a 401 and must not wipe the session.
    // Data source: currentPassword and newPassword from the modal. Token from localStorage.
    // Downstream: AuthContext.changePassword replaces the stored token.
    changePassword: async (passwords, token) => {
        const response = await fetch(`${API_URL}/change-password`, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                Authorization: `Bearer ${token}`,
            },
            body: JSON.stringify(passwords),
        });
        return readAuthResponse(response, 'Could not change password');
    },

    // Purpose: bump tokenVersion on the server so this JWT stops working.
    // Data source: the token in localStorage.
    // Downstream: AuthContext.logout then deletes the local keys.
    logout: async (token) => {
        const response = await fetch(`${API_URL}/logout`, {
            method: 'POST',
            headers: { Authorization: `Bearer ${token}` },
        });
        return readAuthResponse(response, 'Logout failed');
    },

    // Purpose: ask for a reset email. The server answers the same way if the email is unknown.
    // Data source: the email field on the forgot-password page.
    // Downstream: ForgotPassword shows data.message in a toast.
    forgotPassword: async (email) => {
        const response = await fetch(`${API_URL}/forgot-password`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ email }),
        });
        return readAuthResponse(response, 'Could not send reset email');
    },

    // Purpose: set a new password with the token from the email link.
    // Data source: the :token route param and the password field on the reset page.
    // Downstream: ResetPassword toasts data.message, then sends the browser back to sign in.
    resetPassword: async (token, password) => {
        const response = await fetch(`${API_URL}/reset-password/${encodeURIComponent(token)}`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ password }),
        });
        return readAuthResponse(response, 'Could not reset password');
    },
};
