import type { Metadata } from "next";
import Link from "next/link";
import InformationPage from "@/custom_components/InformationPage";

export const metadata: Metadata = {
    title: "Frequently Asked Questions | MediSlot"
};

const questions = [
    {
        question: "How do I create an account?",
        answer: "Select Register, provide the required information and verify your email address using the verification OTP."
    },
    {
        question: "How do I book an appointment?",
        answer: "Log in as a patient, find a doctor, select an available appointment slot and confirm your booking."
    },
    {
        question: "Can I cancel my appointment?",
        answer: "You can request cancellation from your patient appointments page, subject to the appointment status and cancellation rules."
    },
    {
        question: "How can I check my appointment status?",
        answer: "Open your patient dashboard or appointments page to view your current and previous appointments."
    },
    {
        question: "What appointment statuses are available?",
        answer: "MediSlot supports Booked, Completed, Cancelled and No Show appointment statuses."
    },
    {
        question: "How do I reset my password?",
        answer: "Select Forgot Password on the login page and follow the email OTP verification process."
    },
    {
        question: "How do I receive notifications?",
        answer: "Click the notification bell after logging in to view your account updates and appointment notifications."
    },
    {
        question: "What should I do if my doctor has no available slots?",
        answer: "Check the doctor's availability again later or select another doctor with available appointment slots."
    },
    {
        question: "Does MediSlot provide emergency medical treatment?",
        answer: "No. MediSlot is an appointment management platform, not an emergency medical service."
    }
];

export default function FAQPage() {
    return (
        <InformationPage
            title="Frequently Asked Questions"
            description="Find answers to common questions about your account and appointments."
        >
            <section className="space-y-4">
                {questions.map(item => (
                    <details
                        key={item.question}
                        className="rounded-xl border border-line bg-surface p-6"
                    >
                        <summary className="cursor-pointer font-semibold text-heading">
                            {item.question}
                        </summary>

                        <p className="mt-4 text-sm leading-7 text-muted">
                            {item.answer}
                        </p>
                    </details>
                ))}
            </section>

            <section className="mt-8 rounded-2xl bg-hero p-8 text-center">
                <h2 className="text-xl font-bold text-heading">
                    Still have questions?
                </h2>

                <Link href="/contact" className="btn-primary mt-5">
                    Contact Us
                </Link>
            </section>
        </InformationPage>
    );
}