import { Router } from 'express';
import requireAuth from '../middleware/requireAuth.js';
import requireHousehold from '../middleware/requireHousehold.js';
import Chore from '../models/Chore.js';
import ChoreLog from '../models/ChoreLog.js';
import { getMemberIds, choreView, todayKey, parseDay, dayKey, recentActivity } from './chores.js';

const router = Router();
router.use(requireAuth, requireHousehold);
// Every route below can use:
//   req.user        -> { id, name, email, householdId }  (the logged-in user)
//   req.householdId -> the user's household id (filter every query by it!)

// Notifications are built from data that already exists (no extra collection):
//   1. Your chores that are overdue or due in the next 2 days
//   2. What your roommates did in the last 7 days (chores done, expenses, payments)
// The frontend remembers when you last opened the bell and shows the red dot
// only for items newer than that.

const DAY_MS = 24 * 60 * 60 * 1000;

function dueText(name, dueKey) {
  const diff = Math.round((parseDay(dueKey) - parseDay(todayKey())) / DAY_MS);
  if (diff < 0) return `${name} is overdue (${diff === -1 ? '1 day' : `${-diff} days`}). It's your turn.`;
  if (diff === 0) return `Your turn: ${name} is due today.`;
  if (diff === 1) return `Your turn: ${name} is due tomorrow.`;
  return `Your turn: ${name} is due in ${diff} days.`;
}

// GET /api/notifications  ->  { notifications: [{ id, type, text, date }] }  newest first
router.get('/', async (req, res) => {
  const me = String(req.user.id);
  const memberIds = await getMemberIds(req.householdId);
  const soon = dayKey(new Date(parseDay(todayKey()).getTime() + 2 * DAY_MS));

  // 1. My chores due soon
  const chores = await Chore.find({ householdId: req.householdId });
  const mine = chores
    .map((c) => ({ doc: c, view: choreView(c, memberIds) }))
    .filter(({ view }) => view.assigneeId === me && view.dueDate <= soon);

  const dueItems = await Promise.all(mine.map(async ({ doc, view }) => {
    // "date" = when this reminder became relevant: it became my turn, or the chore
    // entered the 2-day window, whichever is later (so the red dot shows up then).
    const last = await ChoreLog.findOne({ choreId: doc._id }).sort({ doneAt: -1 });
    const turnStart = new Date(last?.doneAt ?? doc.createdAt).getTime();
    const windowStart = parseDay(view.dueDate).getTime() - 2 * DAY_MS;
    return {
      id: `due-${view.id}-${view.dueDate}`,
      type: 'chore-due',
      text: dueText(view.name, view.dueDate),
      date: new Date(Math.min(Date.now(), Math.max(turnStart, windowStart))),
      link: '/chores',
    };
  }));

  // 2. What roommates did this week (skip my own actions)
  const since = new Date(Date.now() - 7 * DAY_MS);
  const activity = (await recentActivity(req.householdId, 20, since))
    .filter((a) => a.userId !== me)
    .map((a) => ({ ...a, link: a.type === 'chore' ? '/chores' : '/expenses' }));

  const notifications = [...dueItems, ...activity]
    .sort((a, b) => new Date(b.date) - new Date(a.date))
    .slice(0, 20);
  res.json({ notifications });
});

export default router;
