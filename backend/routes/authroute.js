import express from 'express';
import rateLimit from 'express-rate-limit';
import { registerUser, login, demoLogin, changePassword, logout, forgotPassword, resetPassword } from '../controllers/authcontroller.js';
import { protect } from '../middleware/authmiddleware.js';

const router = express.Router();

// Purpose: cap how often one IP can ask for a reset email.
// Data source: the request IP, counted in memory by express-rate-limit. The count dies when this process restarts.
// Downstream: forgotPassword. Reset is not limited here; the token is already unguessable and single-use.
// A shared store such as Redis only matters with more than one server. This app runs as one process.
const forgotPasswordLimiter = rateLimit({
    windowMs: 15 * 60 * 1000,
    limit: 5,
    standardHeaders: true,
    legacyHeaders: false,
    handler: (req, res) => {
        res.status(429).json({
            message: 'Too many password reset requests. Try again in 15 minutes.',
        });
    },
});

// Purpose: cap how often one IP can open the shared demo.
// Data source: the request IP, counted in memory by express-rate-limit. The count dies when this process restarts.
// Downstream: demoLogin. A busy shared network can hit this; that is the tradeoff of an in-memory limit.
const demoLoginLimiter = rateLimit({
    windowMs: 15 * 60 * 1000,
    limit: 10,
    standardHeaders: true,
    legacyHeaders: false,
    handler: (req, res) => {
        res.status(429).json({
            message: 'Too many demo requests. Try again in 15 minutes.',
        });
    },
});

router.post('/register', registerUser);
router.post('/login', login);
router.post('/demo', demoLoginLimiter, demoLogin);
router.post('/change-password', protect, changePassword);
router.post('/logout', protect, logout);
router.post('/forgot-password', forgotPasswordLimiter, forgotPassword);
router.post('/reset-password/:token', resetPassword);

export default router;
