import mongoose from "mongoose";

const UserSchema = new mongoose.Schema({
    name: {
        type: String,
        required: true
    },
    email: {
        type: String,
        required: true,
        unique: true,
        lowercase: true,
        trim: true,
        match: [/^[^\s@]+@[^\s@]+\.[^\s@]+$/, 'Enter a valid email address']
    },
    password: {
        type: String,
        required: true,
        select: false
    },
    // Bumped on logout and password change. JWTs carry this as `tv`; a mismatch is rejected.
    tokenVersion: {
        type: Number,
        default: 0
    },
    // SHA-256 hex of the reset-link token. The raw token exists only in the email.
    // select:false so User.find() cannot return a value that would let someone reset the account.
    resetPasswordToken: {
        type: String,
        select: false
    },
    // forgotPassword sets this 30 minutes ahead. resetPassword rejects the link after it.
    resetPasswordExpires: {
        type: Date,
        select: false
    },
    // True only for the shared demo member and the demo owner. Login and password
    // routes reject these accounts. A normal signup stays false.
    isDemo: {
        type: Boolean,
        default: false
    }
}, { timestamps: true });

const User = mongoose.model('User', UserSchema);
export default User;
