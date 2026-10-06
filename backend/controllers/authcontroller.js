import crypto from 'crypto';
import User from '../models/User.js';
import bcrypt from 'bcryptjs';
import { signAccessToken } from '../middleware/authmiddleware.js';
import { sendEmail } from '../utils/sendEmail.js';

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

// Same sentence for a real account and a missing one, so the response cannot be used to list users.
const FORGOT_PASSWORD_MESSAGE = 'If an account exists for that email, a reset link is on its way.';

// Short on purpose. A stolen inbox link should die quickly, and 30 minutes is long enough to click it.
const RESET_PASSWORD_MS = 30 * 60 * 1000;

// Purpose: turn a typed email into the form we store and look up.
// Data source: req.body.email.
// Downstream: findUserByEmail, User.create, and forgotPassword.
const normalizeEmail = (email) => String(email || '').trim().toLowerCase();

// Purpose: stop user input from being read as a regular expression.
// Data source: the already-normalized email string.
// Downstream: the case-insensitive fallback query in findUserByEmail.
const escapeRegex = (value) => value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

// Purpose: find an account by email, including older rows saved with mixed case.
// Data source: User collection. withPassword adds the hash, which is hidden by default.
// Downstream: register (duplicate check), login, forgotPassword, and the lowercase rewrite on login.
const findUserByEmail = async (normalized, withPassword = false) => {
    const selectPassword = (query) => (withPassword ? query.select('+password') : query);

    const exact = await selectPassword(User.findOne({ email: normalized }));
    if (exact) return exact;

    return selectPassword(
        User.findOne({ email: new RegExp(`^${escapeRegex(normalized)}$`, 'i') })
    );
};

// Purpose: reject a short password before it is hashed. The schema cannot do this,
// because it only sees the bcrypt string, which is always longer than 6 characters.
// Data source: the plaintext password from the request body.
// Downstream: registerUser and changePassword return 400 when this is false.
const isLongEnough = (password) => typeof password === 'string' && password.length >= 6;

// Purpose: create an account and hand back a JWT for the new user.
// Data source: req.body name, email, and password. User collection for the duplicate check.
// Downstream: AuthContext.register stores the token and the profile.
export const registerUser = async (req, res) => {
    try {
        const name = String(req.body.name || '').trim();
        const email = normalizeEmail(req.body.email);
        const password = req.body.password;

        if (!name) {
            return res.status(400).json({ message: 'Name is required' });
        }
        if (!EMAIL_PATTERN.test(email)) {
            return res.status(400).json({ message: 'Enter a valid email address' });
        }
        if (!isLongEnough(password)) {
            return res.status(400).json({ message: 'Password must be at least 6 characters' });
        }

        const userExist = await findUserByEmail(email);
        if (userExist) {
            return res.status(400).json({ message: 'User already exists!' });
        }

        const salt = await bcrypt.genSalt(10);
        const hashedpassword = await bcrypt.hash(password, salt);

        const user = await User.create({
            name,
            email,
            password: hashedpassword,
        });

        res.status(201).json({
            _id: user.id,
            name: user.name,
            email: user.email,
            token: signAccessToken(user.id, user.tokenVersion),
        });
    } catch (error) {
        if (error.code === 11000) {
            return res.status(400).json({ message: 'User already exists!' });
        }
        console.error(error);
        res.status(500).json({ message: 'Server error' });
    }
};

// Purpose: check email and password, then issue a JWT.
// Data source: req.body email and password. User collection, including the password hash.
// Downstream: AuthContext.login stores the token and the profile.
export const login = async (req, res) => {
    try {
        const email = normalizeEmail(req.body.email);
        const password = req.body.password;

        if (!EMAIL_PATTERN.test(email) || typeof password !== 'string' || !password) {
            return res.status(401).json({ message: 'Invalid credentials' });
        }

        const user = await findUserByEmail(email, true);
        if (!user) {
            return res.status(401).json({ message: 'Invalid credentials' });
        }

        const isMatch = await bcrypt.compare(password, user.password);
        if (!isMatch) {
            return res.status(401).json({ message: 'Invalid credentials' });
        }

        // Older rows may still have mixed case. Rewrite once so the unique index matches.
        if (user.email !== email) {
            user.email = email;
            try {
                await user.save();
            } catch (saveError) {
                console.error('Could not lowercase email', saveError);
            }
        }

        res.json({
            _id: user._id,
            name: user.name,
            email: user.email,
            token: signAccessToken(user._id, user.tokenVersion),
        });
    } catch (error) {
        console.error(error);
        res.status(500).json({ message: 'Server error' });
    }
};

// Purpose: replace the password and kill every token issued before this change.
// Data source: req.body currentPassword and newPassword. User hash via req.user from protect.
// Downstream: the client stores the new token. Older tokens fail the tokenVersion check.
export const changePassword = async (req, res) => {
    try {
        const { currentPassword, newPassword } = req.body;

        if (!currentPassword || !newPassword) {
            return res.status(400).json({ message: 'Current password and new password are required' });
        }
        if (!isLongEnough(newPassword)) {
            return res.status(400).json({ message: 'Password must be at least 6 characters' });
        }

        const user = await User.findById(req.user._id).select('+password');
        if (!user) {
            return res.status(401).json({ message: 'Not authorized, token invalid' });
        }

        const isMatch = await bcrypt.compare(currentPassword, user.password);
        if (!isMatch) {
            return res.status(401).json({ message: 'Current password is incorrect' });
        }

        const salt = await bcrypt.genSalt(10);
        user.password = await bcrypt.hash(newPassword, salt);
        user.tokenVersion = (user.tokenVersion || 0) + 1;
        await user.save();

        res.json({
            _id: user._id,
            name: user.name,
            email: user.email,
            token: signAccessToken(user._id, user.tokenVersion),
        });
    } catch (error) {
        console.error(error);
        res.status(500).json({ message: 'Server error' });
    }
};

// Purpose: invalidate every JWT for this user, including copies stored elsewhere.
// Data source: req.user from protect. Writes tokenVersion on that User document.
// Downstream: the client deletes localStorage. Later requests with the old token get 401.
export const logout = async (req, res) => {
    try {
        const user = await User.findById(req.user._id);
        if (!user) {
            return res.status(401).json({ message: 'Not authorized, token invalid' });
        }

        user.tokenVersion = (user.tokenVersion || 0) + 1;
        await user.save();

        res.json({ message: 'Logged out' });
    } catch (error) {
        console.error(error);
        res.status(500).json({ message: 'Server error' });
    }
};

// Purpose: hash the reset-link token before it touches the database.
// Data source: the hex string from crypto.randomBytes, or the :token param on the reset URL.
// Downstream: forgotPassword stores the hash. resetPassword queries by the same hash.
// A copy of the users collection does not contain a working link, because the raw token is never saved.
const hashResetToken = (rawToken) => {
    return crypto.createHash('sha256').update(rawToken).digest('hex');
};

// Purpose: email a one-time reset link, without saying whether that email is registered.
// Data source: req.body.email. User collection for the lookup. CLIENT_URL for the link.
// Downstream: sendEmail. The client always shows FORGOT_PASSWORD_MESSAGE when this returns 200.
export const forgotPassword = async (req, res) => {
    try {
        const email = normalizeEmail(req.body.email);
        if (!EMAIL_PATTERN.test(email)) {
            return res.status(400).json({ message: 'Enter a valid email address' });
        }

        // Checked before the lookup so a missing env var is a 500 for every caller, not only real accounts.
        const clientUrl = String(process.env.CLIENT_URL || '').replace(/\/$/, '');
        if (!clientUrl) {
            console.error('CLIENT_URL is not set');
            return res.status(500).json({ message: 'Server error' });
        }

        const user = await findUserByEmail(email);

        // A missing user skips the email and still falls through to the same 200 below.
        if (user) {
            try {
                const rawToken = crypto.randomBytes(32).toString('hex');
                const hashedToken = hashResetToken(rawToken);

                // updateOne, not save(). password is select:false and required, so save() can
                // reject the document because that hash was never loaded into memory.
                await User.updateOne(
                    { _id: user._id },
                    {
                        resetPasswordToken: hashedToken,
                        resetPasswordExpires: new Date(Date.now() + RESET_PASSWORD_MS),
                    }
                );

                const resetUrl = `${clientUrl}/reset-password/${rawToken}`;
                const result = await sendEmail({
                    to: user.email,
                    subject: 'Reset your TaskBoard password',
                    html: `<p>We received a request to reset your TaskBoard password.</p><p><a href="${resetUrl}">Reset your password</a></p><p>This link expires in 30 minutes. If you did not ask for this, you can ignore this email.</p><p>${resetUrl}</p>`,
                });

                // Still return the generic 200. A special error here would mean "this email exists".
                if (result.error) {
                    console.error('Reset email failed', result.error.message || result.error);
                }
            } catch (error) {
                console.error('Could not start password reset', error);
            }
        }

        return res.status(200).json({ message: FORGOT_PASSWORD_MESSAGE });
    } catch (error) {
        console.error(error);
        return res.status(500).json({ message: 'Server error' });
    }
};

// Purpose: set a new password from the emailed link, then make that link useless.
// Data source: req.params.token and req.body.password. User collection, matched on the hashed token.
// Downstream: bcrypt, the same salt-and-hash steps as registerUser. tokenVersion goes up so older JWTs fail.
export const resetPassword = async (req, res) => {
    try {
        const rawToken = String(req.params.token || '');
        const password = req.body.password;

        if (!isLongEnough(password)) {
            return res.status(400).json({ message: 'Password must be at least 6 characters' });
        }

        const hashedToken = hashResetToken(rawToken);
        const user = await User.findOne({
            resetPasswordToken: hashedToken,
            resetPasswordExpires: { $gt: new Date() },
        });

        if (!user) {
            return res.status(400).json({ message: 'Reset link is invalid or has expired' });
        }

        const salt = await bcrypt.genSalt(10);
        const hashedPassword = await bcrypt.hash(password, salt);

        // The token is in the filter so a second click, or a second tab, cannot both succeed.
        const updated = await User.updateOne(
            {
                _id: user._id,
                resetPasswordToken: hashedToken,
                resetPasswordExpires: { $gt: new Date() },
            },
            {
                $set: {
                    password: hashedPassword,
                    // Same idea as changePassword. JWTs issued before this reset carry the old tv.
                    tokenVersion: (user.tokenVersion || 0) + 1,
                },
                $unset: {
                    resetPasswordToken: '',
                    resetPasswordExpires: '',
                },
            }
        );

        if (updated.matchedCount === 0) {
            return res.status(400).json({ message: 'Reset link is invalid or has expired' });
        }

        return res.json({ message: 'Password updated. Sign in with your new password.' });
    } catch (error) {
        console.error(error);
        return res.status(500).json({ message: 'Server error' });
    }
};
