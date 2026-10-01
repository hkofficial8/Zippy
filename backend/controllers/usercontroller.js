import User from '../models/User.js';

// Purpose: list registered users so the owner can pick project members.
// Data source: User collection. Password is excluded by selecting name and email only.
// Downstream: ProjectModal renders one checkbox per user on create and on edit.
export const getUsers = async (req, res) => {
    try {
        const users = await User.find().select('name email').sort({ name: 1 });
        res.json(users);
    } catch (error) {
        res.status(500).json({ message: 'Server error', error: error.message });
    }
};
