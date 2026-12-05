import { Navigate, Outlet } from 'react-router-dom';
import { useAuth } from './AuthContext.jsx';

// Wraps routes that need a logged-in user.
// needsHousehold: also require a household (sends them to /welcome if not).
export default function RequireAuth({ needsHousehold = false }) {
  const { user, household, loading } = useAuth();
  if (loading) return null;
  if (!user) return <Navigate to="/login" replace />;
  if (needsHousehold && !household) return <Navigate to="/welcome" replace />;
  return <Outlet />;
}