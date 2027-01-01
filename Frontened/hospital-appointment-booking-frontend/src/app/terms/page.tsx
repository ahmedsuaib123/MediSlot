import type { Metadata } from "next";
import Link from "next/link";
import InformationPage from "@/custom_components/InformationPage";

export const metadata: Metadata = {
    title: "Terms of Service | MediSlot"
};

const terms = [
    {
        title: "Purpose of the Platform",
        content: "MediSlot is designed to demonstrate online hospital appointment booking and management. It is not a provider of medical diagnosis, treatment or emergency care."
    },
    {
        title: "User Accounts",
        content: "Users should provide appropriate account information, verify their email address and keep their passwords and verification codes confidential."
    },
    {
        title: "Appointment Booking",
        content: "Appointments may be booked through available doctor slots. Bookings are subject to slot availability and the application's scheduling rules."
    },
    {
        title: "Cancellation and Attendance",
        content: "Users should review their scheduled appointments and cancel when necessary, subject to the application's cancellation rules. Doctors manage appointment completion and no-show status."
    },
    {
        title: "Acceptable Use",
        content: "Users must not impersonate others, submit misleading information, access unauthorized accounts, interfere with the system or intentionally misuse appointment records."
    },
    {
        title: "Account Management",
        content: "Administrators manage accounts and account activation status according to the platform's role-based permissions."
    },
    {
        title: "System Availability",
        content: "Platform functionality may be interrupted during maintenance, testing or technical failures."
    },
    {
        title: "Academic Use",
        content: "This project is intended for academic demonstration and software evaluation. Users should not rely on it as a substitute for an operational hospital appointment service."
    }
];

export default function TermsPage() {
    return (
        <InformationPage
            title="Terms of Service"
            description="Guidelines for responsible use of the MediSlot platform."
        >
            <section className="space-y-6 rounded-2xl border border-line bg-surface p-6 sm:p-10">
                {terms.map(term => (
                    <article key={term.title}>
                        <h2 className="text-xl font-bold text-heading">
                            {term.title}
                        </h2>

                        <p className="mt-3 leading-7 text-muted">
                            {term.content}
                        </p>
                    </article>
                ))}

                <p className="border-t border-line pt-6 text-sm text-muted">
                    Please also review our{" "}
                    <Link href="/privacy" className="font-semibold text-brand hover:underline">
                        Privacy Policy
                    </Link>.
                </p>
            </section>
        </InformationPage>
    );
}