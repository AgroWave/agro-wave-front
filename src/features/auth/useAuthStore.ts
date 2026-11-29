import { useSyncExternalStore } from "react";
import type { AuthUser } from "../../api/auth";
import { isTokenExpired } from "./sessionExpiry";

const TOKEN_KEY = "agrowave_token";
const USER_KEY = "agrowave_user";
const SESSION_EXPIRED_KEY = "agrowave_session_expired";

export interface AuthState {
  token: string | null;
  user: AuthUser | null;
  isAuthenticated: boolean;
  sessionExpired: boolean;
  setAuth: (token: string, user: AuthUser) => void;
  clearAuth: () => void;
}

interface AuthSnapshot {
  token: string | null;
  user: AuthUser | null;
  sessionExpired: boolean;
}

const listeners: Set<() => void> = new Set();

function notifyListeners() {
  listeners.forEach((listener) => listener());
}

let cachedRawToken: string | null = undefined as unknown as string | null;
let cachedRawUser: string | null = undefined as unknown as string | null;
let cachedRawExpired: string | null = undefined as unknown as string | null;
let cachedSnapshot: AuthSnapshot = { token: null, user: null, sessionExpired: false };

function getSnapshot(): AuthSnapshot {
  try {
    const rawToken = typeof window !== "undefined" ? sessionStorage.getItem(TOKEN_KEY) : null;
    const rawUser = typeof window !== "undefined" ? sessionStorage.getItem(USER_KEY) : null;
    const rawExpired =
      typeof window !== "undefined" ? sessionStorage.getItem(SESSION_EXPIRED_KEY) : null;

    if (rawToken !== cachedRawToken || rawUser !== cachedRawUser || rawExpired !== cachedRawExpired) {
      cachedRawToken = rawToken;
      cachedRawUser = rawUser;
      cachedRawExpired = rawExpired;
      let parsedUser: AuthUser | null = null;
      if (rawUser) {
        try {
          parsedUser = JSON.parse(rawUser);
        } catch {
          parsedUser = null;
        }
      }
      cachedSnapshot = {
        token: rawToken,
        user: parsedUser,
        sessionExpired: rawExpired !== null,
      };
    }
  } catch {
    cachedSnapshot = { token: null, user: null, sessionExpired: false };
  }
  return cachedSnapshot;
}

function subscribe(callback: () => void) {
  listeners.add(callback);
  return () => {
    listeners.delete(callback);
  };
}

/**
 * Ends the current session because the access token expired or was rejected (HTTP 401).
 *
 * Clears the stored token and user, raises the session-expired notice shown on the login
 * page and notifies every subscribed component. Does nothing when there is no session.
 */
export function expireSession(): void {
  try {
    if (sessionStorage.getItem(TOKEN_KEY) === null) {
      return;
    }
    sessionStorage.removeItem(TOKEN_KEY);
    sessionStorage.removeItem(USER_KEY);
    sessionStorage.setItem(SESSION_EXPIRED_KEY, "1");
  } catch {
    return;
  }
  notifyListeners();
}

/**
 * Hook providing client authentication state backed by synchronized sessionStorage.
 * @returns Authentication state and dispatch functions.
 */
export function useAuthStore(): AuthState {
  const snapshot = useSyncExternalStore(subscribe, getSnapshot, getSnapshot);

  const setAuth = (newToken: string, newUser: AuthUser) => {
    try {
      sessionStorage.setItem(TOKEN_KEY, newToken);
      sessionStorage.setItem(USER_KEY, JSON.stringify(newUser));
      sessionStorage.removeItem(SESSION_EXPIRED_KEY);
    } catch {
      // Ignore
    }
    notifyListeners();
  };

  const clearAuth = () => {
    try {
      sessionStorage.removeItem(TOKEN_KEY);
      sessionStorage.removeItem(USER_KEY);
    } catch {
      // Ignore
    }
    notifyListeners();
  };

  return {
    token: snapshot.token,
    user: snapshot.user,
    isAuthenticated: Boolean(snapshot.token && snapshot.user && !isTokenExpired(snapshot.token)),
    sessionExpired: snapshot.sessionExpired,
    setAuth,
    clearAuth,
  };
}
