import { useState } from 'react';
import { Link } from 'react-router-dom';
import { RiFlashlightLine } from 'react-icons/ri';
import { authService } from '../services/authservice.js';
import { notify } from '../notify.js';

const inputClass = 'w-full px-3.5 py-2.5 text-sm bg-slate-50 border border-slate-200 rounded-lg text-slate-800 placeholder-slate-400 focus:outline-none focus:bg-white focus:border-purple-500 focus:ring-2 focus:ring-purple-500/20 transition-all';

// Purpose: collect an email and ask the server to send a reset link.
// Data source: the email field below. POST /api/auth/forgot-password.
// Downstream: authService.forgotPassword. A 200 always uses the server's generic sentence.
export default function ForgotPassword() {
    const [email, setEmail] = useState('');
    const [error, setError] = useState('');
    const [loading, setLoading] = useState(false);
    const [sent, setSent] = useState(false);

    // Purpose: submit the email and stay on this card if the server accepts it.
    // Data source: email state.
    // Downstream: notify.success with the response message. A 400 or 429 stays on the form.
    const handleSubmit = async (e) => {
        e.preventDefault();
        setError('');
        setLoading(true);

        try {
            const data = await authService.forgotPassword(email);
            setSent(true);
            notify.success(data.message);
        } catch (err) {
            setError(err.message || 'Could not send reset email');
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
                <h2 className="text-2xl font-bold tracking-tight text-slate-800">Forgot password</h2>
                <p className="text-sm text-slate-500 mt-2">We will email you a reset link</p>
            </div>

            {sent ? (
                <div>
                    <p className="text-sm text-slate-600 text-center">
                        If an account exists for that email, a reset link is on its way.
                    </p>
                    <Link
                        to="/"
                        className="mt-6 block w-full py-2.5 px-4 bg-purple-600 hover:bg-purple-700 text-white text-sm font-semibold rounded-lg shadow-sm transition-colors text-center"
                    >
                        Back to sign in
                    </Link>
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
                            Email
                        </label>
                        <input
                            type="email"
                            name="email"
                            required
                            pattern="[^\s@]+@[^\s@]+\.[^\s@]+"
                            title="Enter a valid email address"
                            value={email}
                            onChange={(e) => setEmail(e.target.value)}
                            className={inputClass}
                            placeholder="name@company.com"
                        />
                    </div>

                    <button
                        type="submit"
                        disabled={loading}
                        className="w-full py-2.5 px-4 bg-purple-600 hover:bg-purple-700 disabled:opacity-70 text-white text-sm font-semibold rounded-lg shadow-sm transition-colors cursor-pointer"
                    >
                        {loading ? 'Sending...' : 'Send reset link'}
                    </button>
                </form>
            )}

            {!sent && (
                <p className="mt-6 text-center text-sm text-slate-500">
                    Remembered it?{' '}
                    <Link to="/" className="text-purple-600 hover:text-purple-700 font-semibold">
                        Sign in
                    </Link>
                </p>
            )}
        </div>
    );
}
