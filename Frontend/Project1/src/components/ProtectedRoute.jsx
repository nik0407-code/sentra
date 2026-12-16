import { useEffect } from 'react';
import { Navigate, Outlet, useLocation } from 'react-router-dom';
import useAuth from '../hooks/useAuth';
import Loading from './Loading';
import { getDashboardPathByRole } from '../utils/helpers';

export default function ProtectedRoute({ allowedRoles = [], children }) {
  const { user, loading, sessionChecking, isAuthenticated, verifyCurrentSession } = useAuth();
  const location = useLocation();

  // Re-verify session on protected route navigation so backend restarts log out immediately
  useEffect(() => {
    if (isAuthenticated && !sessionChecking) {
      verifyCurrentSession();
    }
  }, [location.pathname, isAuthenticated, sessionChecking, verifyCurrentSession]);

  if (loading || sessionChecking) {
    return <Loading fullScreen message="Verifying your session..." />;
  }

  if (!isAuthenticated) {
    return <Navigate to="/login" state={{ from: location }} replace />;
  }

  if (allowedRoles.length > 0 && !allowedRoles.includes(user?.role)) {
    const redirectPath = getDashboardPathByRole(user?.role);
    return <Navigate to={redirectPath} replace />;
  }

  return children || <Outlet />;
}
