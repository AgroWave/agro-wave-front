import * as React from "react";
import { Navigate } from "react-router";
import { getTokenExpiryMs } from "../features/auth/sessionExpiry";
import { expireSession, useAuthStore } from "../features/auth/useAuthStore";

export interface GuardProps {
  children: React.ReactNode;
}

/**
 * Route guard restricting access to authenticated users with active token.
 *
 * Ends the session when the token reaches its `exp` claim, so the user returns to the
 * login page without waiting for a rejected request.
 * @param props - Wrapped route children.
 * @returns Protected view or redirect to login.
 */
export function ProtectedRoute(props: GuardProps) {
  const { children } = props;
  const { token, isAuthenticated } = useAuthStore();

  React.useEffect(() => {
    if (!token) {
      return;
    }
    const expiryMs = getTokenExpiryMs(token);
    if (expiryMs === null) {
      return;
    }
    const delayMs = expiryMs - Date.now();
    if (delayMs <= 0) {
      expireSession();
      return;
    }
    const timer = window.setTimeout(expireSession, delayMs);
    return () => window.clearTimeout(timer);
  }, [token]);

  if (!isAuthenticated) {
    return <Navigate to="/login" replace />;
  }
  return <>{children}</>;
}

/**
 * Route guard redirecting authenticated users away from public auth pages.
 * @param props - Wrapped route properties.
 * @returns Public view or redirect to application dashboard.
 */
export function PublicOnlyRoute(props: GuardProps) {
  const { children } = props;
  const { isAuthenticated } = useAuthStore();
  if (isAuthenticated) {
    return <Navigate to="/profiles" replace />;
  }
  return <>{children}</>;
}
