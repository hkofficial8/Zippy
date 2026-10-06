import { useState, useContext } from 'react';
import { Link } from 'react-router-dom';
import { RiEyeLine, RiEyeOffLine, RiFlashlightLine } from 'react-icons/ri';
import { AuthContext } from '../context/AuthContext.jsx';

export default function Login({ onViewChange }) {
    const { login } = useContext(AuthContext);
    const [formData, setFormData] = useState({ email: '', password: '' });
    const [showPassword, setShowPassword] = useState(false);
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
        <div className="w-full max-w-md p-8 bg-white rounded-xl border border-slate-200/70 shadow-sm">
            <div className="flex items-center justify-center gap-2.5 mb-6">
                <div className="w-7 h-7 bg-purple-600 rounded-md flex items-center justify-center text-white">
                    <RiFlashlightLine size={15} />
                </div>
                <span className="font-bold text-[15px] text-slate-800 tracking-tight">TaskBoard</span>
            </div>

            <div className="mb-8 text-center">
                <h2 className="text-2xl font-bold tracking-tight text-slate-800">Welcome back</h2>
                <p className="text-sm text-slate-500 mt-2">Sign in to your workspace</p>
            </div>

            {error && (
                <div className="p-3 mb-4 text-sm text-red-600 bg-red-50 border border-red-200 rounded-lg">
                    {error}
                </div>
            )}

            <form onSubmit={handleSubmit} className="space-y-5">
                <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                        Email
                    </label>
                    <input
                        type="email"
                        name="email"
                        required
                        pattern="[^\s@]+@[^\s@]+\.[^\s@]+"
                        title="Enter a valid email address"
                        value={formData.email}
                        onChange={handleChange}
                        className="w-full px-3.5 py-2.5 text-sm bg-slate-50 border border-slate-200 rounded-lg text-slate-800 placeholder-slate-400 focus:outline-none focus:bg-white focus:border-purple-500 focus:ring-2 focus:ring-purple-500/20 transition-all"
                        placeholder="name@company.com"
                    />
                </div>

                <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                        Password
                    </label>
                    <div className="relative">
                        <input
                            type={showPassword ? 'text' : 'password'}
                            name="password"
                            required
                            value={formData.password}
                            onChange={handleChange}
                            className="w-full px-3.5 py-2.5 pr-10 text-sm bg-slate-50 border border-slate-200 rounded-lg text-slate-800 placeholder-slate-400 focus:outline-none focus:bg-white focus:border-purple-500 focus:ring-2 focus:ring-purple-500/20 transition-all"
                            placeholder="••••••••"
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

                <div className="flex justify-end">
                    <Link
                        to="/forgot-password"
                        className="text-xs font-semibold text-purple-600 hover:text-purple-700"
                    >
                        Forgot password?
                    </Link>
                </div>

                <button
                    type="submit"
                    disabled={loading}
                    className="w-full py-2.5 px-4 bg-purple-600 hover:bg-purple-700 disabled:opacity-70 text-white text-sm font-semibold rounded-lg shadow-sm transition-colors cursor-pointer"
                >
                    {loading ? 'Signing in...' : 'Sign in'}
                </button>
            </form>

            <p className="mt-6 text-center text-sm text-slate-500">
                New here?{' '}
                <button
                    type="button"
                    onClick={() => onViewChange('register')}
                    className="text-purple-600 hover:text-purple-700 font-semibold cursor-pointer"
                >
                    Create an account
                </button>
            </p>
        </div>
    );
}