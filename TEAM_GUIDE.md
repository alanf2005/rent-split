# Rent Split – Team Guide

## Running locally
1. Get `server/.env` from Person 1 privately (never commit it).
2. `npm install` in both `server/` and `client/`.
3. Terminal 1: `cd server` → `npm run dev` (API on :4000)
4. Terminal 2: `cd client` → `npm run dev` (app on :5173)
5. Sign up in the app and join the test household with the code Person 1 sends you.

## Git rules
- Never commit to `main` directly. Make a branch: `git checkout -b expenses` / `git checkout -b chores`
- Only edit the files you own (below). Need a change to a shared file? Ask Person 1.
- Push your branch and open a pull request to merge into `main`.
- Before starting work each day: `git checkout main` → `git pull` → `git checkout <your-branch>` → `git merge main`

## Who owns what
| Person | Backend (`server/`) | Frontend (`client/src/`) |
|---|---|---|
| 1 | models/User.js, models/Household.js, routes/auth.js, routes/households.js, middleware/*, index.js | auth/*, App.jsx, main.jsx, api.js, index.css, components/*.jsx (shared ones), pages/Login, Welcome, CreateHousehold, Join |
| 2 | models/Expense.js, models/Payment.js, routes/expenses.js, routes/payments.js, routes/balances.js, seed script | pages/Expenses.jsx, pages/Household.jsx, components/expenses/* (incl. BalanceCard.jsx) |
| 3 | models/Chore.js, models/ChoreLog.js, routes/chores.js, routes/notifications.js | pages/Chores.jsx, pages/Dashboard.jsx, components/chores/* (ChoresThisWeekCard, ActivityFeed), components/notifications/* (NotificationBell) |

## Backend: what you can rely on
Your route file already has `requireAuth` + `requireHousehold`. Inside any route:
- `req.user` → `{ id, name, email, householdId }`
- `req.householdId` → filter EVERY query by it: `Expense.find({ householdId: req.householdId })`
- Save `householdId` on every document you create.
- Send errors as `res.status(400).json({ message: 'Readable message' })`.
- Money is stored in **cents** (whole numbers): $90.00 → `9000`.
- Create your models in `server/models/` (e.g. `models/Expense.js`), following `models/User.js` as an example.

## Frontend: what you can rely on
- `const { user, household, members } = useAuth();` from `auth/AuthContext.jsx`
  - `members` → `[{ id, name, initial, color }]` for avatars, "Paid by", rotation order
- `api('/api/expenses')` / `api('/api/expenses', { method: 'POST', body: {...} })` from `api.js`. Sends the login automatically and throws `Error(message)` on failure.
- `formatMoney(9000)` → `"$90.00"` from `api.js`
- Shared components: `Button`, `Card`, `Field`, `Avatar`, `Modal`, `PageHeader`, and `useToast()` (from `components/Toast.jsx`) for confirmation messages.
- Colors are CSS variables in `index.css`: `var(--teal)`, `var(--coral)`, `var(--green)`, `var(--red)`, …
- Every page must work at phone width (≤ 760px). Test by narrowing the browser.
- Delete the dashed `<Placeholder>` box once your piece is built.

## API routes
| Route | Owner | Status |
|---|---|---|
| /api/auth (register, login, me) | Person 1 | ✅ done |
| /api/households (create, join, me, leave) | Person 1 | ✅ done |
| /api/expenses, /api/payments, /api/balances | Person 2 | stub ready |
| /api/chores, /api/notifications | Person 3 | stub ready |