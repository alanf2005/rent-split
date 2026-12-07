import { Router } from 'express';
import requireAuth from '../middleware/requireAuth.js';
import requireHousehold from '../middleware/requireHousehold.js';
import Expense from '../models/Expense.js';
import Payment from '../models/Payment.js';
import Household from '../models/Household.js';

// ---------------------------------------------------------------------------
// Balance math (pure function, no database, so it's easy to test).
//
// net[user]        > 0  -> the household owes them;  < 0 -> they owe.
// pair[a][b]       > 0  -> b owes a that much;       < 0 -> a owes b.
//
// Expense paid by P, split S gets share s:  net[P] += s, net[S] -= s,
//                                           pair[P][S] += s, pair[S][P] -= s
// Payment from F to T for x:                net[F] += x, net[T] -= x,
//                                           pair[F][T] += x, pair[T][F] -= x
// Every update adds and subtracts the same amount, so all nets add up to 0.
// Only CONFIRMED payments count. Pending ones wait for the receiver to say "Got it".
// (Old payments saved before `status` existed count as confirmed.)
// ---------------------------------------------------------------------------
export const countsTowardBalance = (p) => (p.status ?? 'confirmed') === 'confirmed';

export function calculateBalances(memberIds, expenses, payments) {
  const ids = memberIds.map(String);
  const net = {};
  const pair = {};
  const ensure = (id) => {
    if (!(id in net)) {
      net[id] = 0;
      pair[id] = {};
    }
  };
  ids.forEach(ensure);

  const move = (creditor, debtor, cents) => {
    if (creditor === debtor || cents === 0) return;
    ensure(creditor);
    ensure(debtor);
    net[creditor] += cents;
    net[debtor] -= cents;
    pair[creditor][debtor] = (pair[creditor][debtor] ?? 0) + cents;
    pair[debtor][creditor] = (pair[debtor][creditor] ?? 0) - cents;
  };

  for (const e of expenses) {
    for (const s of e.splits) move(String(e.paidBy), String(s.userId), s.amount);
  }
  for (const p of payments) if (countsTowardBalance(p)) move(String(p.from), String(p.to), p.amount);

  return { net, pair };
}

// Loads a household's expenses + payments and runs the math.
// Exported so other routes (e.g. leaving a household) can reuse it.
export async function getHouseholdBalances(householdId, memberIds = []) {
  const [expenses, payments] = await Promise.all([
    Expense.find({ householdId }).lean(),
    Payment.find({ householdId }).lean(),
  ]);
  return calculateBalances(memberIds, expenses, payments);
}

// True when the user has nothing open with ANY roommate: every pair line is 0
// and no payment to or from them is still waiting for confirmation.
export async function isUserSettled(householdId, userId) {
  const { pair } = await getHouseholdBalances(householdId, [userId]);
  const allZero = Object.values(pair[String(userId)] ?? {}).every((cents) => cents === 0);
  const pending = await Payment.exists({ householdId, status: 'pending', $or: [{ from: userId }, { to: userId }] });
  return allZero && !pending;
}

// ---------------------------------------------------------------------------
const router = Router();
router.use(requireAuth, requireHousehold);

// GET /api/balances
// -> {
//      you: {
//        net, settled, toConfirm,          toConfirm: how many payments YOU need to confirm
//        roommates: [{ userId, amount, pendingOut, pendingIn }]
//      },                                  amount > 0: they owe you
//      members: [{ userId, net }]          pendingOut: cents you sent them, waiting on them
//    }                                     pendingIn:  cents they sent you, waiting on you
router.get('/', async (req, res) => {
  const household = await Household.findById(req.householdId).lean();
  const memberIds = (household?.members ?? []).map(String);

  const { net, pair } = await getHouseholdBalances(req.householdId, memberIds);
  const me = String(req.user.id);
  const pending = await Payment.find({
    householdId: req.householdId,
    status: 'pending',
    $or: [{ from: req.user.id }, { to: req.user.id }],
  }).lean();

  const roommates = Object.keys(pair[me] ?? {})
    .filter((id) => id !== me)
    .map((id) => ({ userId: id, amount: pair[me][id] }));
  // Make sure every current roommate gets a line, even at $0
  for (const id of memberIds) {
    if (id !== me && !roommates.some((r) => r.userId === id)) roommates.push({ userId: id, amount: 0 });
  }
  for (const r of roommates) {
    r.pendingOut = pending.filter((p) => String(p.from) === me && String(p.to) === r.userId).reduce((sum, p) => sum + p.amount, 0);
    r.pendingIn = pending.filter((p) => String(p.to) === me && String(p.from) === r.userId).reduce((sum, p) => sum + p.amount, 0);
  }

  res.json({
    you: {
      net: net[me] ?? 0,
      settled: roommates.every((r) => r.amount === 0) && pending.length === 0,
      toConfirm: pending.filter((p) => String(p.to) === me).length,
      roommates,
    },
    members: Object.keys(net).map((id) => ({ userId: id, net: net[id] })),
  });
});

export default router;
