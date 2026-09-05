import { Navigate, Outlet, useLocation } from "react-router-dom";
import { useAuth } from "../hooks/useAuth";
import type { RoleName } from "../types/user";
import { ROUTES } from "../utils/constants";

type PrivateRouteProps = {
  roles?: RoleName[];
};

export function PrivateRoute({ roles }: PrivateRouteProps) {
  const location = useLocation();
  const { isAuthenticated, user } = useAuth();

  if (!isAuthenticated) {
    return <Navigate to={ROUTES.login} state={{ from: location }} replace />;
  }

  if (roles?.length && !roles.some((role) => user?.roles.includes(role))) {
    return <Navigate to={ROUTES.dashboard} replace />;
  }

  return <Outlet />;
}
