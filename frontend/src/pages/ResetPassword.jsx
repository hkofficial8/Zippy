import { useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { RiEyeLine, RiEyeOffLine, RiFlashlightLine } from 'react-icons/ri';
import { authService } from '../services/authservice.js';
import { notify } from '../notify.js';

const inputClass = 'w-full px-3.5 py-2.5 pr-10 text-sm bg-slate-50 border border-slate-200 rounded-lg text-slate-800 placeholder-slate-400 focus:outline-none focus:bg-white focus:border-purple-500 focus:ring-2 focus:ring-purple-500/20 transition-all';

// Purpose: drop the local JWT before showing the sign-in screen.
// Data source: localStorage keys "token" and "jira_user".
// Downstream: a full page load of "/". AuthContext then reads an empty session.
// A client-side navigate is not enough: App would still treat this tab as signed in.
const leaveForSignIn = () => {
    localStorage.removeItem('token');
    localStorage.removeItem('jira_user');
    window.location.assign('/');
};

// Purpose: set a new password from the token in the email link.
// Data source: the :token param and the password field. POST /api/auth/reset-password/:token.
// Downstream: authService.resetPassword, then leaveForSignIn.
export default function ResetPassword() {
    const { token } = useParams();
    const [password, setPassword] = useState('');
    const [showPassword, setShowPassword] = useState(false);
    const [error, setError] = useState('');
    const [loading, setLoading] = useState(false);
    const [done, setDone] = useState(false);

    // Purpose: send the new password and the link token together.
    // Data source: password state and the token from the URL.
    // Downstream: notify.success, then the done view. A 400 stays on this form.
    const handleSubmit = async (e) => {
        e.preventDefault();
        setError('');
        setLoading(true);

        try {
            const data = await authService.resetPassword(token, password);
            setDone(true);
            notify.success(data.message);
        } catch (err) {
            setError(err.message || 'Could not reset password');
        } finally {
            setLoading(false);
        }
    };

    return (
        <div className="w-full max-w-md p-8 bg-white rounded-xl border border-slate-200/70 shadow-sm">
            <div className="flex items-center justify-center gap-2.5 mb-6">
                <div className="w-7 h-7 bg-purple-600 rounded-md flex items-center justify-center text-white">
                    <RiFlashlightLine size={15} />
                </div>
                <span className="font-bold text-[15px] text-slate-800 tracking-tight">TaskBoard</span>
            </div>

            <div className="mb-8 text-center">
                <h2 className="text-2xl font-bold tracking-tight text-slate-800">Choose a new password</h2>
                <p className="text-sm text-slate-500 mt-2">This link works once and expires in 30 minutes</p>
            </div>

            {done ? (
                <div>
                    <p className="text-sm text-slate-600 text-center">
                        Password updated. Sign in with your new password.
                    </p>
                    <button
                        type="button"
                        onClick={leaveForSignIn}
                        className="mt-6 w-full py-2.5 px-4 bg-purple-600 hover:bg-purple-700 text-white text-sm font-semibold rounded-lg shadow-sm transition-colors cursor-pointer"
                    >
                        Sign in
                    </button>
                </div>
            ) : (
                <form onSubmit={handleSubmit} className="space-y-5">
                    {error && (
                        <div className="p-3 text-sm text-red-600 bg-red-50 border border-red-200 rounded-lg">
                            {error}
                        </div>
                    )}

                    <div>
                        <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                            New password
                        </label>
                        <div className="relative">
                            <input
                                type={showPassword ? 'text' : 'password'}
                                name="password"
                                required
                                minLength={6}
                                value={password}
                                onChange={(e) => setPassword(e.target.value)}
                                className={inputClass}
                                placeholder="Min 6 characters"
                            />
                            <button
                                type="button"
                                onClick={() => setShowPassword((prev) => !prev)}
                                className="absolute inset-y-0 right-0 flex items-center pr-3 text-slate-400 hover:text-slate-600"
                                aria-label={showPassword ? 'Hide password' : 'Show password'}
                            >
                                {showPassword ? <RiEyeOffLine size={16} /> : <RiEyeLine size={16} />}
                            </button>
                        </div>
                    </div>

                    <button
                        type="submit"
                        disabled={loading}
                        className="w-full py-2.5 px-4 bg-purple-600 hover:bg-purple-700 disabled:opacity-70 text-white text-sm font-semibold rounded-lg shadow-sm transition-colors cursor-pointer"
                    >
                        {loading ? 'Saving...' : 'Update password'}
                    </button>
                </form>
            )}

            {!done && (
                <p className="mt-6 text-center text-sm text-slate-500">
                    <Link to="/forgot-password" className="text-purple-600 hover:text-purple-700 font-semibold">
                        Request a new link
                    </Link>
                </p>
            )}
        </div>
    );
}
