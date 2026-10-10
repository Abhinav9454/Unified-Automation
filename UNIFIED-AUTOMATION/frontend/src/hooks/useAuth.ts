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
      isAdmin: Boolean(auth.user?.roles?.some((r) => r === "ROLE_ADMIN" || (r as string) === "ADMIN")),
      isVerified: Boolean(
        auth.user?.approvalStatus === "APPROVED" ||
        auth.user?.roles?.some((r) => r === "ROLE_ADMIN" || (r as string) === "ADMIN")
      ),
    }),
    [auth],
  );
}
