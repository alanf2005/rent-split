import jwt from 'jsonwebtoken';
import User from '../models/User.js';

// Put this on any route that needs a logged-in user.
// After it runs: req.user = { id, name, email, householdId }
export default async function requireAuth(req, res, next) {
  const header = req.headers.authorization || '';
  const token = header.startsWith('Bearer ') ? header.slice(7) : null;
  if (!token) return res.status(401).json({ message: 'Please log in.' });

  try {
    const { userId } = jwt.verify(token, process.env.JWT_SECRET);
    const user = await User.findById(userId);
    if (!user) return res.status(401).json({ message: 'Please log in again.' });
    req.user = user.toPublic();
    next();
  } catch {
    return res.status(401).json({ message: 'Your session expired. Please log in again.' });
  }
}