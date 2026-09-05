import { useMemo } from "react";
import { useAppSelector } from "../store/hooks";

export function useAuth() {
  const auth = useAppSelector((state) => state.auth);

  return useMemo(
    () => ({
      accessToken: auth.accessToken,
      refreshToken: auth.refreshToken,
      user: auth.user,
      isAuthenticated: Boolean(auth.accessToken),
      isAdmin: Boolean(auth.user?.roles.includes("ROLE_ADMIN")),
      isSuperAdmin: Boolean(auth.user?.roles.includes("ROLE_SUPER_ADMIN")),
    }),
    [auth],
  );
}
