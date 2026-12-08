import { Router } from 'express';
import mongoose from 'mongoose';
import requireAuth from '../middleware/requireAuth.js';
import requireHousehold from '../middleware/requireHousehold.js';
import Chore from '../models/Chore.js';
import ChoreLog from '../models/ChoreLog.js';
import Household from '../models/Household.js';
import User from '../models/User.js';

const router = Router();
router.use(requireAuth, requireHousehold);
// Every route below can use:
//   req.user        -> { id, name, email, householdId }  (the logged-in user)
//   req.householdId -> the user's household id (filter every query by it!)

/* ------------------------------------------------------------------ */
/* Helpers (also used by routes/notifications.js)                      */
/* ------------------------------------------------------------------ */

export const FREQUENCIES = ['daily', 'weekly', 'biweekly', 'monthly'];
const DAYS = { daily: 1, weekly: 7, biweekly: 14 };
const pad = (n) => String(n).padStart(2, '0');

// Due dates are calendar days. We store them at 12:00 UTC so they show as the
// same day in every US time zone. 'YYYY-MM-DD' -> Date (or null if invalid).
export function parseDay(value) {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(value || '');
  if (!m) return null;
  const d = new Date(Date.UTC(+m[1], +m[2] - 1, +m[3], 12));
  return d.getUTCDate() === +m[3] ? d : null; // rejects 2026-02-31 etc.
}

// Date -> 'YYYY-MM-DD' (the calendar day it represents)
export const dayKey = (date) => new Date(date).toISOString().slice(0, 10);

export function todayKey() {
  const n = new Date();
  return `${n.getFullYear()}-${pad(n.getMonth() + 1)}-${pad(n.getDate())}`;
}

function addInterval(date, frequency) {
  const d = new Date(date);
  if (frequency === 'monthly') d.setUTCMonth(d.getUTCMonth() + 1);
  else d.setUTCDate(d.getUTCDate() + DAYS[frequency]);
  return d;
}

// After a chore is done: push the due date forward one interval.
// If it was so overdue that the new date is still in the past, count from today.
function nextDueDate(prevDue, frequency) {
  const today = parseDay(todayKey());
  const next = addInterval(prevDue, frequency);
  return next < today ? addInterval(today, frequency) : next;
}

export async function getMemberIds(householdId) {
  const household = await Household.findById(householdId).select('members');
  return new Set((household?.members ?? []).map(String));
}

// Index in chore.rotation of whoever is on duty, skipping people who left the household.
export function assigneeIndex(chore, memberIds) {
  const len = chore.rotation.length;
  for (let k = 0; k < len; k++) {
    const i = (chore.currentIndex + k) % len;
    if (memberIds.has(String(chore.rotation[i]))) return i;
  }
  return -1;
}

function nextActiveIndex(chore, fromIndex, memberIds) {
  const len = chore.rotation.length;
  for (let k = 1; k <= len; k++) {
    const i = (fromIndex + k) % len;
    if (memberIds.has(String(chore.rotation[i]))) return i;
  }
  return fromIndex;
}

// The shape the frontend gets for every chore
export function choreView(chore, memberIds) {
  const idx = assigneeIndex(chore, memberIds);
  const nextIdx = idx === -1 ? -1 : nextActiveIndex(chore, idx, memberIds);
  return {
    id: chore._id,
    name: chore.name,
    frequency: chore.frequency,
    rotation: chore.rotation.map(String).filter((id) => memberIds.has(id)),
    assigneeId: idx === -1 ? null : String(chore.rotation[idx]),
    nextUpId: nextIdx === -1 ? null : String(chore.rotation[nextIdx]),
    dueDate: dayKey(chore.dueDate),
    createdAt: chore.createdAt,
  };
}

export async function userNames(ids) {
  const users = await User.find({ _id: { $in: [...new Set(ids.map(String))] } }).select('name');
  const map = new Map(users.map((u) => [String(u._id), u.name]));
  return (id) => map.get(String(id)) ?? 'Former roommate';
}

export const money = (cents) => `$${(Math.abs(Number(cents) || 0) / 100).toFixed(2)}`;

// Checks name / frequency / rotation / dueDate from a request body.
// partial = true for PATCH (only check fields that were sent).
function readChoreBody(body, memberIds, partial) {
  const data = {};
  if (!partial || body.name !== undefined) {
    const name = String(body.name ?? '').trim();
    if (!name) return { error: 'Chore name is required.' };
    if (name.length > 60) return { error: 'Chore name must be 60 characters or less.' };
    data.name = name;
  }
  if (!partial || body.frequency !== undefined) {
    const frequency = body.frequency ?? 'weekly';
    if (!FREQUENCIES.includes(frequency)) return { error: 'Pick how often this chore repeats.' };
    data.frequency = frequency;
  }
  if (!partial || body.rotation !== undefined) {
    const rotation = Array.isArray(body.rotation) ? body.rotation.map(String) : [];
    if (rotation.length === 0) return { error: 'Pick at least one roommate for the rotation.' };
    if (new Set(rotation).size !== rotation.length) return { error: 'Each roommate can only be in the rotation once.' };
    if (!rotation.every((id) => memberIds.has(id))) return { error: 'Everyone in the rotation must be in your household.' };
    data.rotation = rotation;
  }
  if (!partial || body.dueDate !== undefined) {
    const dueDate = body.dueDate ? parseDay(body.dueDate) : parseDay(todayKey());
    if (!dueDate) return { error: 'Pick a valid first due date.' };
    data.dueDate = dueDate;
  }
  return { data };
}

const badId = (id) => !mongoose.isValidObjectId(id);

async function findChore(req) {
  if (badId(req.params.id)) return null;
  return Chore.findOne({ _id: req.params.id, householdId: req.householdId });
}

/* ------------------------------------------------------------------ */
/* Routes                                                               */
/* Specific paths (/logs, /activity) come BEFORE /:id on purpose.       */
/* ------------------------------------------------------------------ */

// GET /api/chores  ->  { chores: [...] }  soonest due first
router.get('/', async (req, res) => {
  const memberIds = await getMemberIds(req.householdId);
  const chores = await Chore.find({ householdId: req.householdId }).sort({ dueDate: 1, name: 1 });
  res.json({ chores: chores.map((c) => choreView(c, memberIds)) });
});

// POST /api/chores  { name, frequency, rotation: [userId], dueDate: 'YYYY-MM-DD' }  ->  { chore }
router.post('/', async (req, res) => {
  const memberIds = await getMemberIds(req.householdId);
  const { data, error } = readChoreBody(req.body ?? {}, memberIds, false);
  if (error) return res.status(400).json({ message: error });

  const chore = await Chore.create({ ...data, currentIndex: 0, householdId: req.householdId, createdBy: req.user.id });
  res.status(201).json({ chore: choreView(chore, memberIds) });
});

// GET /api/chores/logs?month=2026-12   (or ?limit=10 for the latest ones)  ->  { logs: [...] }
router.get('/logs', async (req, res) => {
  const filter = { householdId: req.householdId };
  if (req.query.month) {
    const m = /^(\d{4})-(\d{2})$/.exec(req.query.month);
    if (!m) return res.status(400).json({ message: 'Month must look like 2026-12.' });
    filter.doneAt = { $gte: new Date(+m[1], +m[2] - 1, 1), $lt: new Date(+m[1], +m[2], 1) };
  }
  const limit = Math.min(Number(req.query.limit) || 100, 200);
  const logs = await ChoreLog.find(filter).sort({ doneAt: -1 }).limit(limit);
  const nameOf = await userNames(logs.map((l) => l.userId));
  res.json({
    logs: logs.map((l) => ({
      id: l._id,
      choreId: l.choreId,
      choreName: l.choreName,
      userId: String(l.userId),
      userName: nameOf(l.userId),
      doneAt: l.doneAt,
    })),
  });
});

// GET /api/chores/activity?limit=5  ->  { activity: [{ id, type, text, date, userId }] }
// Chores done + (once Person 2's models exist) expenses and payments, newest first.
router.get('/activity', async (req, res) => {
  const limit = Math.min(Number(req.query.limit) || 5, 20);
  const items = await recentActivity(req.householdId, limit);
  res.json({ activity: items.slice(0, limit) });
});

export async function recentActivity(householdId, limit, since) {
  const dateFilter = since ? { $gte: since } : undefined;
  const logs = await ChoreLog.find({ householdId, ...(dateFilter && { doneAt: dateFilter }) })
    .sort({ doneAt: -1 }).limit(limit).lean();

  // Person 2's models register themselves when their route files load (index.js imports them).
  // We only READ them. Field names are guessed with fallbacks; adjust once Person 2's schema is final.
  const Expense = mongoose.models.Expense;
  const Payment = mongoose.models.Payment;
  const recent = (Model) => Model
    ? Model.find({ householdId, ...(dateFilter && { createdAt: dateFilter }) }).sort({ createdAt: -1 }).limit(limit).lean()
    : [];
  const [expenses, payments] = await Promise.all([recent(Expense), recent(Payment)]).catch(() => [[], []]);

  const payerOf = (e) => e.paidBy ?? e.payerId ?? e.createdBy ?? e.userId;
  const fromOf = (p) => p.from ?? p.fromUser ?? p.fromUserId ?? p.payerId ?? p.paidBy;
  const toOf = (p) => p.to ?? p.toUser ?? p.toUserId ?? p.payeeId ?? p.paidTo;
  const nameOf = await userNames([
    ...logs.map((l) => l.userId),
    ...expenses.map(payerOf), ...payments.map(fromOf), ...payments.map(toOf),
  ].filter(Boolean));

  const items = [
    ...logs.map((l) => ({
      id: `chore-${l._id}`, type: 'chore', userId: String(l.userId), date: l.doneAt,
      text: `${nameOf(l.userId)} finished ${l.choreName}`,
    })),
    ...expenses.map((e) => ({
      id: `expense-${e._id}`, type: 'expense', userId: String(payerOf(e) ?? ''), date: e.createdAt,
      text: `${nameOf(payerOf(e))} added ${e.description ?? e.title ?? e.name ?? 'an expense'} · ${money(e.amount ?? e.amountCents ?? e.total)}`,
    })),
    ...payments.map((p) => ({
      id: `payment-${p._id}`, type: 'payment', userId: String(fromOf(p) ?? ''), date: p.createdAt,
      text: `${nameOf(fromOf(p))} paid ${nameOf(toOf(p))} ${money(p.amount ?? p.amountCents)}`,
    })),
  ];
  return items.sort((a, b) => new Date(b.date) - new Date(a.date));
}

// POST /api/chores/logs/:logId/undo  ->  { chore }   (undo your own latest "mark done")
router.post('/logs/:logId/undo', async (req, res) => {
  if (badId(req.params.logId)) return res.status(404).json({ message: 'That chore record was not found.' });
  const log = await ChoreLog.findOne({ _id: req.params.logId, householdId: req.householdId });
  if (!log) return res.status(404).json({ message: 'That chore record was not found.' });
  if (String(log.userId) !== String(req.user.id)) {
    return res.status(403).json({ message: 'You can only undo chores you marked done.' });
  }
  const chore = await Chore.findOne({ _id: log.choreId, householdId: req.householdId });
  if (!chore) return res.status(400).json({ message: 'That chore was deleted, so it cannot be undone.' });

  const latest = await ChoreLog.findOne({ choreId: chore._id }).sort({ doneAt: -1, _id: -1 });
  if (!latest?._id.equals(log._id)) {
    return res.status(400).json({ message: 'Someone has done this chore since, so it cannot be undone.' });
  }

  chore.currentIndex = log.prevIndex < chore.rotation.length ? log.prevIndex : 0;
  chore.dueDate = log.prevDueDate;
  await chore.save();
  await log.deleteOne();
  res.json({ chore: choreView(chore, await getMemberIds(req.householdId)) });
});

// PATCH /api/chores/:id  { any of name, frequency, rotation, dueDate }  ->  { chore }
router.patch('/:id', async (req, res) => {
  const chore = await findChore(req);
  if (!chore) return res.status(404).json({ message: 'Chore not found.' });
  const memberIds = await getMemberIds(req.householdId);
  const { data, error } = readChoreBody(req.body ?? {}, memberIds, true);
  if (error) return res.status(400).json({ message: error });

  if (data.rotation) {
    // Keep the same person on duty if they're still in the new rotation
    const idx = assigneeIndex(chore, memberIds);
    const current = idx === -1 ? null : String(chore.rotation[idx]);
    const newIdx = data.rotation.indexOf(current);
    chore.currentIndex = newIdx === -1 ? 0 : newIdx;
  }
  Object.assign(chore, data);
  await chore.save();
  res.json({ chore: choreView(chore, memberIds) });
});

// DELETE /api/chores/:id  ->  { ok: true }   (history entries stay, they keep the chore name)
router.delete('/:id', async (req, res) => {
  const chore = await findChore(req);
  if (!chore) return res.status(404).json({ message: 'Chore not found.' });
  await chore.deleteOne();
  res.json({ ok: true });
});

// POST /api/chores/:id/done  ->  { chore, logId }   (only the person on duty can mark it)
router.post('/:id/done', async (req, res) => {
  const chore = await findChore(req);
  if (!chore) return res.status(404).json({ message: 'Chore not found.' });
  const memberIds = await getMemberIds(req.householdId);
  const idx = assigneeIndex(chore, memberIds);
  if (idx === -1 || String(chore.rotation[idx]) !== String(req.user.id)) {
    return res.status(403).json({ message: "It's not your turn for this chore." });
  }

  const log = await ChoreLog.create({
    householdId: req.householdId,
    choreId: chore._id,
    choreName: chore.name,
    userId: req.user.id,
    prevIndex: chore.currentIndex,
    prevDueDate: chore.dueDate,
  });

  chore.currentIndex = nextActiveIndex(chore, idx, memberIds);
  chore.dueDate = nextDueDate(chore.dueDate, chore.frequency);
  await chore.save();
  res.json({ chore: choreView(chore, memberIds), logId: log._id });
});

export default router;
