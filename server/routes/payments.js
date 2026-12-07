import { Router } from 'express';
import mongoose from 'mongoose';
import requireAuth from '../middleware/requireAuth.js';
import requireHousehold from '../middleware/requireHousehold.js';
import Payment from '../models/Payment.js';
import Household from '../models/Household.js';

const router = Router();
router.use(requireAuth, requireHousehold);
// Every route below can use:
//   req.user        -> { id, name, email, householdId }  (the logged-in user)
//   req.householdId -> the user's household id (filter every query by it!)

// GET /api/payments  ->  { payments: [...] }  newest first
router.get('/', async (req, res) => {
  const payments = await Payment.find({ householdId: req.householdId }).sort({ createdAt: -1 });
  res.json({ payments });
});

// POST /api/payments  { to, amount, from?, note? }  ->  { payment }
// `from` defaults to you. You can also record a roommate paying you (from: them, to: you),
// but you can't record a payment between two other people.
// - You paid them   -> saved as 'pending' until they confirm they got it
// - They paid you   -> saved as 'confirmed' right away (you're the one who got the money)
router.post('/', async (req, res) => {
  const { to, amount, note = '' } = req.body;
  const from = String(req.body.from ?? req.user.id);
  const me = String(req.user.id);

  if (!Number.isInteger(amount) || amount <= 0) {
    return res.status(400).json({ message: 'Amount must be more than $0.00.' });
  }
  const household = await Household.findById(req.householdId).lean();
  const members = (household?.members ?? []).map(String);
  if (!members.includes(from) || !members.includes(String(to))) {
    return res.status(400).json({ message: 'Both people must be in your household.' });
  }
  if (from === String(to)) return res.status(400).json({ message: "You can't pay yourself." });
  if (from !== me && String(to) !== me) {
    return res.status(400).json({ message: 'You can only record payments you sent or received.' });
  }

  const payment = await Payment.create({
    householdId: req.householdId,
    from,
    to,
    amount,
    note: String(note).trim(),
    status: String(to) === me ? 'confirmed' : 'pending',
    respondedAt: String(to) === me ? new Date() : null,
    createdBy: req.user.id,
  });
  res.status(201).json({ payment });
});

// POST /api/payments/:id/confirm   ("Got it")          ->  { payment }
// POST /api/payments/:id/decline   ("Didn't get it")   ->  { payment }
// Only the person who was paid can answer, and only while it's pending.
async function respond(req, res, status) {
  if (!mongoose.isValidObjectId(req.params.id)) return res.status(404).json({ message: 'Payment not found.' });
  const payment = await Payment.findOne({ _id: req.params.id, householdId: req.householdId });
  if (!payment) return res.status(404).json({ message: 'Payment not found.' });
  if (String(payment.to) !== String(req.user.id)) {
    return res.status(403).json({ message: 'Only the person who was paid can confirm this.' });
  }
  if (payment.status !== 'pending') return res.status(400).json({ message: `This payment was already ${payment.status}.` });

  payment.status = status;
  payment.respondedAt = new Date();
  await payment.save();
  res.json({ payment });
}
router.post('/:id/confirm', (req, res) => respond(req, res, 'confirmed'));
router.post('/:id/decline', (req, res) => respond(req, res, 'declined'));

// DELETE /api/payments/:id  ->  { ok: true }
// Only the person who SENT the money can delete or cancel it. That can only put the debt
// back on themselves, so the person who was paid can't erase a payment they received.
router.delete('/:id', async (req, res) => {
  if (!mongoose.isValidObjectId(req.params.id)) return res.status(404).json({ message: 'Payment not found.' });
  const payment = await Payment.findOne({ _id: req.params.id, householdId: req.householdId });
  if (!payment) return res.status(404).json({ message: 'Payment not found.' });
  if (String(payment.from) !== String(req.user.id)) {
    return res.status(403).json({ message: 'Only the person who sent this payment can delete it.' });
  }
  await payment.deleteOne();
  res.json({ ok: true });
});

export default router;
