import { useState, useContext } from 'react';
import { RiEyeLine, RiEyeOffLine } from 'react-icons/ri';
import { AuthContext } from '../context/AuthContext.jsx';
import { notify } from '../notify.js';

export default function Register({ onViewChange }) {
    const { register, loginDemo } = useContext(AuthContext);
    const [formData, setFormData] = useState({ name: '', email: '', password: '' });
    const [showPassword, setShowPassword] = useState(false);
    const [error, setError] = useState('');
    const [loading, setLoading] = useState(false);
    const [demoLoading, setDemoLoading] = useState(false);

    const handleChange = (e) => {
        setFormData({ ...formData, [e.target.name]: e.target.value });
    };

    const handleSubmit = async (e) => {
        e.preventDefault();
        setError('');
        setLoading(true);

        try {
            await register(formData);
        } catch (err) {
            setError(err.message || 'Registration failed');
        } finally {
            setLoading(false);
        }
    };

    // Purpose: open the shared demo without creating an account.
    // Data source: POST /api/auth/demo through loginDemo. No form fields.
    // Downstream: AuthContext sets the user, and App.jsx switches to the dashboard.
    const handleDemo = async () => {
        setError('');
        setDemoLoading(true);
        try {
            await loginDemo();
        } catch (err) {
            notify.error(err.message || 'Could not open the demo');
        } finally {
            setDemoLoading(false);
        }
    };

    const busy = loading || demoLoading;

    return (
        <div className="w-full max-w-md p-8 bg-white rounded-xl border border-slate-200/70 shadow-sm">
            <div className="flex justify-center mb-6">
                <span className="font-bold text-[15px] text-purple-600 tracking-tight">Zippy</span>
            </div>

            <div className="mb-8 text-center">
                <h2 className="text-2xl font-bold tracking-tight text-slate-800">Create an account</h2>
                <p className="text-sm text-slate-500 mt-2">Start a workspace on Zippy</p>
            </div>

            {error && (
                <div className="p-3 mb-4 text-sm text-red-600 bg-red-50 border border-red-200 rounded-lg">
                    {error}
                </div>
            )}

            <form onSubmit={handleSubmit} className="space-y-5">
                <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                        Full name
                    </label>
                    <input
                        type="text"
                        name="name"
                        required
                        value={formData.name}
                        onChange={handleChange}
                        className="w-full px-3.5 py-2.5 text-sm bg-slate-50 border border-slate-200 rounded-lg text-slate-800 placeholder-slate-400 focus:outline-none focus:bg-white focus:border-purple-500 focus:ring-2 focus:ring-purple-500/20 transition-all"
                        placeholder="Your name"
                    />
                </div>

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
                            minLength={6}
                            value={formData.password}
                            onChange={handleChange}
                            className="w-full px-3.5 py-2.5 pr-10 text-sm bg-slate-50 border border-slate-200 rounded-lg text-slate-800 placeholder-slate-400 focus:outline-none focus:bg-white focus:border-purple-500 focus:ring-2 focus:ring-purple-500/20 transition-all"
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
                    disabled={busy}
                    className="w-full py-2.5 px-4 bg-purple-600 hover:bg-purple-700 disabled:opacity-70 text-white text-sm font-semibold rounded-lg shadow-sm transition-colors cursor-pointer"
                >
                    {loading ? 'Creating account...' : 'Create account'}
                </button>
            </form>

            <button
                type="button"
                onClick={handleDemo}
                disabled={busy}
                className="mt-3 w-full py-2.5 px-4 bg-white border border-slate-200 hover:bg-slate-50 disabled:opacity-70 text-slate-700 text-sm font-semibold rounded-lg transition-colors cursor-pointer"
            >
                {demoLoading ? 'Opening demo...' : 'Try Demo'}
            </button>

            <p className="mt-6 text-center text-sm text-slate-500">
                Already have an account?{' '}
                <button
                    type="button"
                    onClick={() => onViewChange('login')}
                    className="text-purple-600 hover:text-purple-700 font-semibold cursor-pointer"
                >
                    Sign in
                </button>
            </p>
        </div>
    );
}