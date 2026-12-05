import { Router } from 'express';
import bcrypt from 'bcrypt';
import jwt from 'jsonwebtoken';
import User from '../models/User.js';
import requireAuth from '../middleware/requireAuth.js';

const router = Router();

const makeToken = (user) => jwt.sign({ userId: user._id }, process.env.JWT_SECRET, { expiresIn: '7d' });

// POST /api/auth/register  { name, email, password }  ->  { token, user }
router.post('/register', async (req, res) => {
  const { name, email, password } = req.body;
  if (!name?.trim() || !email?.trim() || !password) {
    return res.status(400).json({ message: 'Name, email, and password are required.' });
  }
  if (password.length < 8) {
    return res.status(400).json({ message: 'Password must be at least 8 characters.' });
  }
  const exists = await User.findOne({ email: email.toLowerCase().trim() });
  if (exists) return res.status(409).json({ message: 'An account with that email already exists.' });

  const passwordHash = await bcrypt.hash(password, 10);
  const user = await User.create({ name, email, passwordHash });
  res.status(201).json({ token: makeToken(user), user: user.toPublic() });
});

// POST /api/auth/login  { email, password }  ->  { token, user }
router.post('/login', async (req, res) => {
  const { email, password } = req.body;
  const user = await User.findOne({ email: (email || '').toLowerCase().trim() });
  const ok = user && (await bcrypt.compare(password || '', user.passwordHash));
  if (!ok) return res.status(401).json({ message: 'Wrong email or password.' });
  res.json({ token: makeToken(user), user: user.toPublic() });
});

// GET /api/auth/me  ->  { user }
router.get('/me', requireAuth, (req, res) => {
  res.json({ user: req.user });
});

export default router;