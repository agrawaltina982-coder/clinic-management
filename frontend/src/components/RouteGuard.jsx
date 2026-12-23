import { Navigate, Outlet, useLocation } from 'react-router-dom';
import { useAuth } from '../context/AuthContext.jsx';
import { FullPageSpinner } from './Spinner.jsx';

const HOME_BY_ROLE = {
  admin: '/admin',
  doctor: '/doctor',
  patient: '/patient',
};

export function homePathFor(role) {
  return HOME_BY_ROLE[role] || '/login';
}

// Blocks unauthenticated users, and sends users with the wrong role to their own area.
export function RequireRole({ roles }) {
  const { user, loading } = useAuth();
  const location = useLocation();

  if (loading) return <FullPageSpinner />;
  if (!user) return <Navigate to="/login" replace state={{ from: location.pathname }} />;
  if (roles && !roles.includes(user.role)) return <Navigate to={homePathFor(user.role)} replace />;
  return <Outlet />;
}

// Used on the login and register pages: signed-in users skip straight to their home.
export function GuestOnly() {
  const { user, loading } = useAuth();
  if (loading) return <FullPageSpinner />;
  if (user) return <Navigate to={homePathFor(user.role)} replace />;
  return <Outlet />;
}
