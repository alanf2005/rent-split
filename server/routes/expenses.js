import { Router } from 'express';
import mongoose from 'mongoose';
import requireAuth from '../middleware/requireAuth.js';
import requireHousehold from '../middleware/requireHousehold.js';
import Expense from '../models/Expense.js';
import Household from '../models/Household.js';

const router = Router();
router.use(requireAuth, requireHousehold);
// Every route below can use:
//   req.user        -> { id, name, email, householdId }  (the logged-in user)
//   req.householdId -> the user's household id (filter every query by it!)

async function memberIdsOf(householdId) {
  const household = await Household.findById(householdId).lean();
  return (household?.members ?? []).map(String);
}

const isPositiveCents = (n) => Number.isInteger(n) && n > 0;

// Split `total` cents evenly. Leftover cents go to the first people in the list,
// so the shares always add up to the total exactly.
// splitEvenly(1000, [A, B, C]) -> A: 334, B: 333, C: 333
export function splitEvenly(total, userIds) {
  const base = Math.floor(total / userIds.length);
  const leftover = total - base * userIds.length;
  return userIds.map((userId, i) => ({ userId, amount: base + (i < leftover ? 1 : 0) }));
}

// GET /api/expenses  ->  { expenses: [...] }  newest first
router.get('/', async (req, res) => {
  const expenses = await Expense.find({ householdId: req.householdId }).sort({ createdAt: -1 });
  res.json({ expenses });
});

// POST /api/expenses
// Even split:   { description, amount, paidBy, splitType: 'even', participants: [userId, ...] }
// Custom split: { description, amount, paidBy, splitType: 'custom', splits: [{ userId, amount }, ...] }
// All amounts in cents. -> { expense }
router.post('/', async (req, res) => {
  const { description, amount, paidBy, splitType = 'even', participants, splits } = req.body;

  if (!description?.trim()) return res.status(400).json({ message: 'Add a description.' });
  if (!isPositiveCents(amount)) return res.status(400).json({ message: 'Amount must be more than $0.00.' });

  const members = await memberIdsOf(req.householdId);
  const payer = String(paidBy ?? req.user.id);
  if (!members.includes(payer)) return res.status(400).json({ message: 'The payer must be in your household.' });

  let finalSplits;
  if (splitType === 'even') {
    const people = [...new Set((participants ?? members).map(String))];
    if (people.length === 0) return res.status(400).json({ message: 'Pick at least one person to split with.' });
    if (!people.every((id) => members.includes(id))) {
      return res.status(400).json({ message: 'Everyone in the split must be in your household.' });
    }
    finalSplits = splitEvenly(amount, people);
  } else if (splitType === 'custom') {
    if (!Array.isArray(splits) || splits.length === 0) {
      return res.status(400).json({ message: 'Add at least one person to the split.' });
    }
    const ids = splits.map((s) => String(s.userId));
    if (new Set(ids).size !== ids.length) return res.status(400).json({ message: 'Each person can only appear once.' });
    if (!ids.every((id) => members.includes(id))) {
      return res.status(400).json({ message: 'Everyone in the split must be in your household.' });
    }
    if (!splits.every((s) => Number.isInteger(s.amount) && s.amount >= 0)) {
      return res.status(400).json({ message: 'Each share must be $0.00 or more.' });
    }
    const assigned = splits.reduce((sum, s) => sum + s.amount, 0);
    if (assigned !== amount) {
      return res.status(400).json({ message: 'The shares must add up to the total.' });
    }
    finalSplits = splits.filter((s) => s.amount > 0).map((s) => ({ userId: String(s.userId), amount: s.amount }));
  } else {
    return res.status(400).json({ message: 'Split type must be "even" or "custom".' });
  }

  const expense = await Expense.create({
    householdId: req.householdId,
    description: description.trim(),
    amount,
    paidBy: payer,
    splitType,
    splits: finalSplits,
    createdBy: req.user.id,
  });
  res.status(201).json({ expense });
});

// DELETE /api/expenses/:id  ->  { ok: true }
// Only the person who PAID can delete it. Deleting only cancels what others owe them,
// so someone who owes money can't delete the expense to get out of paying.
router.delete('/:id', async (req, res) => {
  if (!mongoose.isValidObjectId(req.params.id)) return res.status(404).json({ message: 'Expense not found.' });
  // Match the household too, so nobody can delete another household's expense
  const expense = await Expense.findOne({ _id: req.params.id, householdId: req.householdId });
  if (!expense) return res.status(404).json({ message: 'Expense not found.' });
  if (String(expense.paidBy) !== String(req.user.id)) {
    return res.status(403).json({ message: 'Only the person who paid can delete this expense.' });
  }
  await expense.deleteOne();
  res.json({ ok: true });
});

export default router;
