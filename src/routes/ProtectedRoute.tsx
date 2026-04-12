// src/routes/ProtectedRoute.tsx
import { Navigate } from "react-router-dom";
import { getCurrentUser } from "src/utils/api/authService";

type Role = 'admin' | 'manager' | 'contributor';

interface ProtectedRouteProps {
  children: JSX.Element;
  requiredRole?: Role;
}

const ROLE_HIERARCHY: Record<Role, number> = {
  admin: 3,
  manager: 2,
  contributor: 1,
};

const ProtectedRoute = ({ children, requiredRole }: ProtectedRouteProps) => {
  const currentUser = getCurrentUser();
  const isAuthenticated = Boolean(currentUser && currentUser.token);

  if (!isAuthenticated) {
    return <Navigate to="/auth/login" replace />;
  }

  if (requiredRole) {
    const rawRole = (currentUser?.user?.role || 'contributor').toLowerCase();
    const normalizedRole = (['admin', 'manager', 'contributor'].includes(rawRole)
      ? rawRole
      : 'contributor') as Role;
    const userLevel = ROLE_HIERARCHY[normalizedRole] ?? 0;
    const requiredLevel = ROLE_HIERARCHY[requiredRole];

    if (userLevel < requiredLevel) {
      return <Navigate to="/dashboard" replace />;
    }
  }

  return children;
};

export default ProtectedRoute;
