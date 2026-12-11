import { SignIn } from "@clerk/nextjs";
import type { Metadata } from "next";

export const metadata: Metadata = { title: "Sign in" };

/**
 * `[[...sign-in]]` — an OPTIONAL catch-all. Double brackets match /sign-in AND
 * /sign-in/factor-two, /sign-in/sso-callback, and every other step Clerk
 * navigates to during a login. A plain page.tsx here 404s the moment a user
 * has 2FA enabled or signs in with Google, which is the kind of bug that only
 * shows up for the accounts you did not test with.
 */
export default function SignInPage() {
    return (
        <main className="flex min-h-dvh items-center justify-center bg-background p-4">
            <SignIn />
        </main>
    );
}
