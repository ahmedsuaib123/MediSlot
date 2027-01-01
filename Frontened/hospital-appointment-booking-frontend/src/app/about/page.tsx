import type { Metadata } from "next";
import InformationPage from "@/custom_components/InformationPage";

export const metadata: Metadata = {
    title: "About Us | MediSlot"
};

const features = [
    {
        title: "Doctor Discovery",
        description: "Explore doctors based on their specialization, experience and consultation fees."
    },
    {
        title: "Online Appointment Booking",
        description: "View available appointment slots and book appointments online."
    },
    {
        title: "Appointment Management",
        description: "Manage bookings, cancellations and appointment status."
    },
    {
        title: "Role-Based Dashboards",
        description: "Dedicated dashboards for administrators, doctors and patients."
    },
    {
        title: "Notifications",
        description: "Receive account updates, appointment notifications and reminders."
    },
    {
        title: "Account Security",
        description: "Email verification, password reset and authenticated account access."
    }
];

export default function AboutPage() {
    return (
        <InformationPage
            title="About MediSlot"
            description="Simplifying healthcare appointment booking and management through technology."
        >
            <section className="rounded-2xl border border-line bg-surface p-8">
                <h2 className="text-2xl font-bold text-heading">
                    Who We Are
                </h2>

                <p className="mt-4 leading-7 text-muted">
                    MediSlot is a web-based hospital appointment booking
                    and management system designed to connect patients,
                    doctors and administrators through a single platform.
                </p>

                <h2 className="mt-8 text-2xl font-bold text-heading">
                    Our Mission
                </h2>

                <p className="mt-4 leading-7 text-muted">
                    Our mission is to simplify appointment scheduling,
                    improve communication and reduce the complexity
                    of managing healthcare appointments.
                </p>
            </section>

            <h2 className="mb-6 mt-10 text-2xl font-bold text-heading">
                What We Offer
            </h2>

            <section className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
                {features.map(feature => (
                    <article
                        key={feature.title}
                        className="rounded-2xl border border-line bg-surface p-6"
                    >
                        <h3 className="font-bold text-heading">
                            {feature.title}
                        </h3>

                        <p className="mt-3 text-sm leading-6 text-muted">
                            {feature.description}
                        </p>
                    </article>
                ))}
            </section>

            <section className="mt-8 rounded-2xl bg-hero p-8">
                <h2 className="text-xl font-bold text-heading">
                    About the Project
                </h2>

                <p className="mt-3 leading-7 text-muted">
                    MediSlot was developed as a full-stack academic
                    software project using Next.js, NestJS,
                    TypeScript, PostgreSQL and TypeORM.
                </p>
            </section>

        </InformationPage>
    );
}