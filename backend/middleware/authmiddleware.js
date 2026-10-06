import jwt from 'jsonwebtoken';
import User from '../models/User.js';

// Purpose: read JWT_SECRET and refuse a string baked into the repo.
// Data source: process.env.JWT_SECRET, loaded by dotenv in server.js.
// Downstream: signAccessToken and userFromAccessToken.
export const jwtSecret = () => {
    const secret = process.env.JWT_SECRET;
    if (!secret) {
        throw new Error('JWT_SECRET is not set');
    }
    return secret;
};

// Purpose: sign a 30-day access token that includes the user's tokenVersion.
// Data source: user id and tokenVersion from the User document.
// Downstream: register, login, and change-password put this string in the JSON body.
export const signAccessToken = (id, tokenVersion) => {
    return jwt.sign(
        { id, tv: tokenVersion || 0 },
        jwtSecret(),
        { expiresIn: '30d' }
    );
};

// Purpose: verify a bearer token and return the user only if tokenVersion still matches.
// Data source: the raw JWT. User collection, looked up by the id inside the token.
// Downstream: protect sets req.user. Socket auth sets socket.user. A mismatch throws.
export const userFromAccessToken = async (token) => {
    const decoded = jwt.verify(token, jwtSecret());
    const user = await User.findById(decoded.id).select('-password');
    if (!user) {
        throw new Error('Not authorized, token invalid');
    }

    const currentVersion = user.tokenVersion || 0;
    const tokenVersion = decoded.tv || 0;
    if (tokenVersion !== currentVersion) {
        throw new Error('Not authorized, token invalid');
    }

    return user;
};

// Purpose: block a route unless the Authorization header carries a still-valid JWT.
// Data source: req.headers.authorization ("Bearer <token>").
// Downstream: route handlers read req.user. A bad token stops here with 401.
export const protect = async (req, res, next) => {
    if (
        req.headers.authorization &&
        req.headers.authorization.startsWith('Bearer')
    ) {
        try {
            const token = req.headers.authorization.split(' ')[1];
            req.user = await userFromAccessToken(token);
            return next();
        } catch (error) {
            console.error('Token verification error', error);
            return res.status(401).json({ message: 'Not authorized, token invalid' });
        }
    }

    return res.status(401).json({ message: 'Not authorized, no token' });
};
