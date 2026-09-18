import { useState, useContext } from 'react';
import { AuthContext } from '../context/AuthContext.jsx';

export default function Login({ onViewChange }) {
    const { login } = useContext(AuthContext);
    const [formData, setFormData] = useState({ email: '', password: '' });
    const [error, setError] = useState('');
    const [loading, setLoading] = useState(false);

    // Updates our "scratchpad" state whenever a user types
    const handleChange = (e) => {
        setFormData({ ...formData, [e.target.name]: e.target.value });
    };

    const handleSubmit = async (e) => {
        e.preventDefault();
        setError('');
        setLoading(true);

        try {
            await login(formData);
            // Once logged in, the global state changes and App.jsx will automatically redirect us!
        } catch (err) {
            setError(err.message || 'Invalid email or password');
        } finally {
            setLoading(false);
        }
    };

    return (
        <div className="w-full max-w-md p-8 bg-slate-800 rounded-xl border border-slate-700 shadow-2xl">
            <div className="mb-8 text-center">
                <h2 className="text-3xl font-bold tracking-tight text-white">Welcome Back</h2>
                <p className="text-sm text-slate-400 mt-2">Access your mini Jira command center</p>
            </div>

            {error && (
                <div className="p-3 mb-4 text-sm text-red-400 bg-red-950/50 border border-red-800 rounded-lg">
                    {error}
                </div>
            )}

            <form onSubmit={handleSubmit} className="space-y-5">
                <div>
                    <label className="block text-xs font-semibold uppercase tracking-wider text-slate-400 mb-2">
                        Email Address
                    </label>
                    <input
                        type="email"
                        name="email"
                        required
                        value={formData.email}
                        onChange={handleChange}
                        className="w-full px-4 py-2.5 bg-slate-900 border border-slate-700 rounded-lg text-white placeholder-slate-500 focus:outline-none focus:border-blue-500 focus:ring-1 focus:ring-blue-500 transition-colors"
                        placeholder="name@company.com"
                    />
                </div>

                <div>
                    <label className="block text-xs font-semibold uppercase tracking-wider text-slate-400 mb-2">
                        Password
                    </label>
                    <input
                        type="password"
                        name="password"
                        required
                        value={formData.password}
                        onChange={handleChange}
                        className="w-full px-4 py-2.5 bg-slate-900 border border-slate-700 rounded-lg text-white placeholder-slate-500 focus:outline-none focus:border-blue-500 focus:ring-1 focus:ring-blue-500 transition-colors"
                        placeholder="••••••••"
                    />
                </div>

                <button
                    type="submit"
                    disabled={loading}
                    className="w-full py-3 px-4 bg-blue-600 hover:bg-blue-500 disabled:bg-blue-800 text-white font-medium rounded-lg transition-colors shadow-lg shadow-blue-600/20 cursor-pointer"
                >
                    {loading ? 'Authenticating...' : 'Sign In'}
                </button>
            </form>

            <p className="mt-6 text-center text-sm text-slate-400">
                New to the platform?{' '}
                <button
                    onClick={() => onViewChange('register')}
                    className="text-blue-400 hover:underline font-medium cursor-pointer"
                >
                    Create an account
                </button>
            </p>
        </div>
    );
}