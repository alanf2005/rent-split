import { Routes, Route, Navigate } from 'react-router-dom';
import AppShell from './components/AppShell.jsx';
import RequireAuth from './auth/RequireAuth.jsx';

// Person 1 (auth + onboarding)
import Login from './pages/Login.jsx';
import Welcome from './pages/Welcome.jsx';
import CreateHousehold from './pages/CreateHousehold.jsx';
import Join from './pages/Join.jsx';
// Person 2 (expenses + household page)
import Expenses from './pages/Expenses.jsx';
import Household from './pages/Household.jsx';
// Person 3 (chores + dashboard layout)
import Chores from './pages/Chores.jsx';
import Dashboard from './pages/Dashboard.jsx';

export default function App() {
  return (
    <Routes>
      {/* Anyone */}
      <Route path="/login" element={<Login />} />

      {/* Logged in, may not have a household yet */}
      <Route element={<RequireAuth />}>
        <Route path="/welcome" element={<Welcome />} />
        <Route path="/create" element={<CreateHousehold />} />
        <Route path="/join" element={<Join />} />
      </Route>

      {/* Logged in AND in a household: the main app */}
      <Route element={<RequireAuth needsHousehold />}>
        <Route element={<AppShell />}>
          <Route path="/" element={<Dashboard />} />
          <Route path="/expenses" element={<Expenses />} />
          <Route path="/chores" element={<Chores />} />
          <Route path="/household" element={<Household />} />
        </Route>
      </Route>

      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}