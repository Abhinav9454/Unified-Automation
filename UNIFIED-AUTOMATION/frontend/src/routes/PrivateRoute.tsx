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
    const next = encodeURIComponent(location.pathname + location.search);
    return <Navigate to={`${ROUTES.login}?next=${next}`} state={{ from: location }} replace />;
  }

  if (
    roles?.length &&
    !roles.some((role) =>
      user?.roles?.some((r) => r === role || (role === "ROLE_ADMIN" && (r as string) === "ADMIN")),
    )
  ) {
    return <Navigate to={ROUTES.dashboard} replace />;
  }

  return <Outlet />;
}

export const RequireAuth = PrivateRoute;

