// Person 2 · adds sample expenses + a payment to a household for testing.
// Usage (from the server folder):  node seed-expenses.js RENT-ABCD
// Add --clear to delete that household's expenses and payments first.
import 'dotenv/config';
import mongoose from 'mongoose';
import Household from './models/Household.js';
import Expense from './models/Expense.js';
import Payment from './models/Payment.js';
import { splitEvenly } from './routes/expenses.js';

const code = (process.argv[2] || '').toUpperCase();
const clear = process.argv.includes('--clear');
if (!code) {
  console.log('Usage: node seed-expenses.js RENT-ABCD [--clear]');
  process.exit(1);
}

await mongoose.connect(process.env.MONGODB_URI);
const household = await Household.findOne({ inviteCode: code });
if (!household) {
  console.log(`No household with invite code ${code}`);
  process.exit(1);
}
const ids = household.members.map(String);
if (ids.length < 2) {
  console.log('Join this household with at least 2 accounts first.');
  process.exit(1);
}
const householdId = household._id;
const [a, b] = ids;

if (clear) {
  await Expense.deleteMany({ householdId });
  await Payment.deleteMany({ householdId });
  console.log('Cleared old expenses and payments.');
}

const samples = [
  { description: 'Groceries', amount: 8450, paidBy: a },
  { description: 'Internet bill', amount: 6000, paidBy: b },
  { description: 'Paper towels + soap', amount: 1000, paidBy: a }, // shows the leftover-cent rule with 3 people
];
for (const s of samples) {
  await Expense.create({ householdId, ...s, splitType: 'even', splits: splitEvenly(s.amount, ids), createdBy: s.paidBy });
}
await Payment.create({ householdId, from: b, to: a, amount: 1500, note: 'Venmo', status: 'confirmed', respondedAt: new Date(), createdBy: b });

console.log(`Added ${samples.length} expenses and 1 payment to ${household.name}.`);
await mongoose.disconnect();
