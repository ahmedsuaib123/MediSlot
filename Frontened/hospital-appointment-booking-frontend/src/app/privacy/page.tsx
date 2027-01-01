import type { Metadata } from "next";
import Link from "next/link";
import InformationPage from "@/custom_components/InformationPage";

export const metadata: Metadata = {
    title: "Privacy Policy | MediSlot"
};

const sections = [
    {
        title: "Information We Collect",
        content: "MediSlot stores account information such as name, email address, contact number, age, gender and blood group. Patient profiles may also contain addresses, emergency contact details and profile pictures."
    },
    {
        title: "Appointment Information",
        content: "Appointment records include the selected doctor, appointment slot, booking reason, consultation fee, appointment status and relevant booking dates."
    },
    {
        title: "How We Use Information",
        content: "Information is used for account management, email verification, appointment scheduling, administrative operations, notifications and appointment reminders."
    },
    {
        title: "Authentication and Cookies",
        content: "MediSlot uses JWT-based authentication and an HttpOnly session cookie. Passwords are stored using bcrypt hashing. Email OTP verification is used for account verification and password recovery."
    },
    {
        title: "Access to Information",
        content: "The application uses role-based access controls to restrict information according to administrator, doctor and patient permissions."
    },
    {
        title: "Email Communication",
        content: "Email addresses are used to deliver verification codes, password recovery messages and supported appointment communications through the configured email service."
    },
    {
        title: "Data Management",
        content: "Users can update supported profile information through their accounts. Requests regarding account data or removal should be directed to the project administrator and may depend on existing appointment records."
    },
    {
        title: "Academic Project Notice",
        content: "MediSlot is an academic software project. This demonstration should not be used to store confidential medical records or sensitive personal information from real patients."
    }
];

export default function PrivacyPage() {
    return (
        <InformationPage
            title="Privacy Policy"
            description="Understand how MediSlot collects, uses and manages information."
        >
            <section className="space-y-6 rounded-2xl border border-line bg-surface p-6 sm:p-10">
                {sections.map(section => (
                    <article key={section.title}>
                        <h2 className="text-xl font-bold text-heading">
                            {section.title}
                        </h2>

                        <p className="mt-3 leading-7 text-muted">
                            {section.content}
                        </p>
                    </article>
                ))}

                <div className="border-t border-line pt-6">
                    <h2 className="text-xl font-bold text-heading">
                        Privacy Questions
                    </h2>

                    <p className="mt-3 text-muted">
                        For questions about your information, please visit our{" "}
                        <Link href="/contact" className="font-semibold text-brand hover:underline">
                            Contact Us
                        </Link>{" "}
                        page.
                    </p>
                </div>
            </section>
        </InformationPage>
    );
}