import { clerkMiddleware } from "@clerk/nextjs/server";

/**
 * Session hydration only. No route protection lives here.
 *
 * Named `proxy.ts`, not `middleware.ts`: Next 16 renamed the convention and
 * warns on the old name. Clerk 7.6.1 recognises both.
 *
 * WHY THE PROTECTION MOVED OUT.
 * The first version of this file used `createRouteMatcher` to list public
 * routes and called `auth.protect()` on everything else. Clerk 7.6.1 deprecates
 * that helper, and the reason is worth understanding rather than just obeying:
 * middleware matches on the URL PATH, but Next does not always route by path.
 * Rewrites, parallel routes, intercepting routes, and route groups all mean the
 * component that reads the data can be reached by a path the matcher never
 * anticipated. The check then guards a spelling of the URL instead of the
 * resource, and a resource reachable by two paths is protected on one of them.
 *
 * So the check now lives where the data does — app/(dashboard)/layout.tsx —
 * which is on the path of EVERY dashboard render regardless of how the request
 * was routed. `clerkMiddleware()` still runs, because `auth()` needs the
 * session it attaches to the request.
 *
 * This is defence in depth, not the only defence. The FastAPI backend
 * independently verifies the Clerk JWT and resolves org_id from it on every
 * call (Phase 2 `require_org`). Bypassing everything here would reveal an empty
 * shell and nothing else.
 */
export default clerkMiddleware();

export const config = {
    matcher: [
        // Everything except Next's build output and static assets. Running auth
        // on every .woff2 and .png is pure latency on the critical path.
        "/((?!_next|[^?]*\\.(?:html?|css|js(?!on)|jpe?g|webp|png|gif|svg|ttf|woff2?|ico|csv|docx?|xlsx?|zip|webmanifest)).*)",
        // API and tRPC routes always run, including ones ending in a file
        // extension.
        "/(api|trpc)(.*)",
    ],
};
