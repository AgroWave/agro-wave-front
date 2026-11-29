import {
  MutationCache,
  QueryCache,
  QueryClient,
  QueryClientProvider,
} from "@tanstack/react-query";
import * as React from "react";
import { expireSession } from "../features/auth/useAuthStore";

/**
 * Ends the session when an authenticated request is rejected with HTTP 401.
 * @param error - Error thrown by an API call (`ApiError` with `code`).
 */
function handleUnauthorized(error: unknown): void {
  if (isUnauthorized(error)) {
    expireSession();
  }
}

/**
 * Tells whether an API error is an HTTP 401 rejection.
 * @param error - Error thrown by an API call.
 * @returns `true` for an `ApiError` with code `HTTP_401`.
 */
function isUnauthorized(error: unknown): boolean {
  return (error as { code?: string } | null)?.code === "HTTP_401";
}

const queryClient = new QueryClient({
  queryCache: new QueryCache({ onError: handleUnauthorized }),
  mutationCache: new MutationCache({ onError: handleUnauthorized }),
  defaultOptions: {
    queries: {
      staleTime: 1000 * 60 * 5,
      retry: (failureCount, error) => !isUnauthorized(error) && failureCount < 1,
      refetchOnWindowFocus: false,
    },
  },
});

export interface AppProvidersProps {
  children: React.ReactNode;
}

/**
 * Root application providers wrapper configuring TanStack Query.
 * @param props - Child component tree.
 * @returns Component wrapped in essential contexts.
 */
export function AppProviders(props: AppProvidersProps) {
  const { children } = props;
  return (
    <QueryClientProvider client={queryClient}>
      {children}
    </QueryClientProvider>
  );
}
