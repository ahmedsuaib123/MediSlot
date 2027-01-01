import { Suspense } from "react";
import { redirect } from "next/navigation";
import { getSession } from "@/services/session";

async function AccountContent() {
    let session;

    try {
        session = await getSession();
    } catch {
        return (
            <main className="mx-auto max-w-3xl p-6">
                <section
                    role="alert"
                    className="rounded-2xl border border-line bg-surface p-8"
                >
                    <p className="text-red-700">
                        Unable to load account information.
                    </p>
                    <form action="/account" method="get">
                        <button type="submit" className="btn-primary mt-4">
                            Try again
                        </button>
                    </form>
                </section>
            </main>
        );
    }

    // Authentication Validation
    if (!session) {
        redirect("/login");
    }

    // Role-Based Dashboard Redirect
    switch (session.account.role) {
        case "PATIENT":
            redirect("/patient/dashboard");

        case "DOCTOR":
            redirect("/doctor/dashboard");

        case "ADMIN":
            redirect("/admin/dashboard");

        default:
            redirect("/");
    }
}

export default function AccountPage() {
    return (
        <Suspense
            fallback={
                <p className="p-10 text-center text-muted">
                    Loading account...
                </p>
            }
        >
            <AccountContent />
        </Suspense>
    );
}