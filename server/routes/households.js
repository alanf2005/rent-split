import { Router } from 'express';
import Household from '../models/Household.js';
import User from '../models/User.js';
import requireAuth from '../middleware/requireAuth.js';

const router = Router();
router.use(requireAuth);

const COLORS = ['#E76F51', '#3A7BD5', '#D98E04', '#23895F', '#8E44AD', '#C0392B'];
const CODE_CHARS = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'; // no 0/O or 1/I to avoid confusion

async function newInviteCode() {
  for (;;) {
    let code = 'RENT-';
    for (let i = 0; i < 4; i++) code += CODE_CHARS[Math.floor(Math.random() * CODE_CHARS.length)];
    if (!(await Household.exists({ inviteCode: code }))) return code;
  }
}

// Shape every teammate can rely on for showing names and avatars
async function householdView(household) {
  const members = await User.find({ _id: { $in: household.members } });
  return {
    id: household._id,
    name: household.name,
    address: household.address,
    inviteCode: household.inviteCode,
    adminId: household.adminId,
    members: household.members.map((memberId, i) => {
      const m = members.find((u) => u._id.equals(memberId));
      return { id: memberId, name: m?.name ?? 'Former member', initial: (m?.name?.[0] ?? '?').toUpperCase(), color: COLORS[i % COLORS.length] };
    }),
  };
}

// POST /api/households  { name, address }  ->  { household }
router.post('/', async (req, res) => {
  if (req.user.householdId) return res.status(400).json({ message: 'You are already in a household.' });
  const { name, address } = req.body;
  if (!name?.trim()) return res.status(400).json({ message: 'Household name is required.' });

  const household = await Household.create({
    name, address, inviteCode: await newInviteCode(), members: [req.user.id], adminId: req.user.id,
  });
  await User.updateOne({ _id: req.user.id }, { householdId: household._id });
  res.status(201).json({ household: await householdView(household) });
});

// POST /api/households/join  { code }  ->  { household }
router.post('/join', async (req, res) => {
  if (req.user.householdId) return res.status(400).json({ message: 'You are already in a household.' });
  const code = (req.body.code || '').toUpperCase().trim();
  const household = await Household.findOne({ inviteCode: code });
  if (!household) return res.status(404).json({ message: 'No household found with that code.' });

  household.members.push(req.user.id);
  await household.save();
  await User.updateOne({ _id: req.user.id }, { householdId: household._id });
  res.json({ household: await householdView(household) });
});

// GET /api/households/me  ->  { household }   (household is null if not in one)
router.get('/me', async (req, res) => {
  if (!req.user.householdId) return res.json({ household: null });
  const household = await Household.findById(req.user.householdId);
  res.json({ household: household ? await householdView(household) : null });
});

// POST /api/households/leave  ->  { ok: true }
router.post('/leave', async (req, res) => {
  const household = await Household.findById(req.user.householdId);
  if (household) {
    household.members = household.members.filter((m) => !m.equals(req.user.id));
    if (household.members.length === 0) await household.deleteOne();
    else {
      if (household.adminId.equals(req.user.id)) household.adminId = household.members[0];
      await household.save();
    }
  }
  await User.updateOne({ _id: req.user.id }, { householdId: null });
  res.json({ ok: true });
});

export default router;