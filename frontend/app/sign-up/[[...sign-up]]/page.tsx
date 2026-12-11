import { SignUp } from "@clerk/nextjs";
import type { Metadata } from "next";

export const metadata: Metadata = { title: "Create an account" };

export default function SignUpPage() {
    return (
        <main className="flex min-h-dvh items-center justify-center bg-background p-4">
            <SignUp />
        </main>
    );
}
