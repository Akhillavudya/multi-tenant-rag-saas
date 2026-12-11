"use client";

import { useAuth } from "@clerk/nextjs";
import { useMemo } from "react";

import { createApiClient, type ApiClient } from "@/lib/api";

/**
 * The API client, wired to the signed-in user's Clerk session.
 *
 * Why a hook and not a module-level `export const api = createApiClient(...)`:
 * the token is per-session and short-lived. Clerk's `getToken` refreshes it
 * silently when it is about to expire, so the client must call that function at
 * request time — not capture a string once at import time and serve a stale
 * token for the rest of the tab's life.
 *
 * Client-side only. Server Components use `auth()` from @clerk/nextjs/server
 * and build their own client; sharing this hook there would fail because hooks
 * cannot run on the server.
 */
export function useApi(): ApiClient {
    const { getToken } = useAuth();

    // Memoised on getToken's identity, which Clerk keeps stable for the life of
    // the session. Without this, every render produces a new client object, and
    // any `useEffect(..., [api])` downstream would re-fire on every render —
    // an infinite fetch loop that looks like a networking bug.
    return useMemo(() => createApiClient(() => getToken()), [getToken]);
}
