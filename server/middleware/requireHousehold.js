// Put this AFTER requireAuth on any route that needs a household
// (expenses, payments, balances, chores, notifications).
// After it runs: req.householdId is the user's household id.
export default function requireHousehold(req, res, next) {
  if (!req.user?.householdId) {
    return res.status(403).json({ message: 'Create or join a household first.' });
  }
  req.householdId = req.user.householdId;
  next();
}