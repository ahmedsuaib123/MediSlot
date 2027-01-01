import type { Metadata } from "next";
import Link from "next/link";
import InformationPage from "@/custom_components/InformationPage";
import { siteInfo } from "@/data/site-info";

export const metadata: Metadata = {
    title: "Contact Us | MediSlot"
};

export default function ContactPage() {
    const hasContact = Boolean(
        siteInfo.email || siteInfo.phone || siteInfo.address
    );

    return (
        <InformationPage
            title="Contact Us"
            description="Get in touch regarding account assistance, appointment management and technical support."
        >
            <section className="rounded-2xl border border-line bg-surface p-8">
                <h2 className="text-2xl font-bold text-heading">
                    Contact Information
                </h2>

                <div className="mt-6 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">

                    {siteInfo.email && (
                        <article className="rounded-xl bg-hero p-6">
                            <h3 className="font-bold text-heading">
                                Email
                            </h3>

                            <a
                                href={`mailto:${siteInfo.email}`}
                                className="mt-3 block break-all text-sm text-brand hover:underline"
                            >
                                {siteInfo.email}
                            </a>
                        </article>
                    )}

                    {siteInfo.phone && (
                        <article className="rounded-xl bg-hero p-6">
                            <h3 className="font-bold text-heading">
                                Phone
                            </h3>

                            <a
                                href={`tel:${siteInfo.phone.replace(/[^\d+]/g, "")}`}
                                className="mt-3 block text-sm text-brand hover:underline"
                            >
                                {siteInfo.phone}
                            </a>
                        </article>
                    )}

                    {siteInfo.address && (
                        <article className="rounded-xl bg-hero p-6">
                            <h3 className="font-bold text-heading">
                                Address
                            </h3>

                            <p className="mt-3 text-sm leading-6 text-muted">
                                {siteInfo.address}
                            </p>
                        </article>
                    )}

                </div>

                {!hasContact && (
                    <p className="text-muted">
                        Contact information has not been published yet.
                    </p>
                )}
            </section>

            <section className="mt-8 rounded-2xl bg-hero p-8">
                <h2 className="text-xl font-bold text-heading">
                    How Can We Help?
                </h2>

                <ul className="mt-4 list-disc space-y-3 pl-5 text-sm text-muted">
                    <li>Account registration and login issues</li>
                    <li>Email verification and password recovery</li>
                    <li>Appointment booking and cancellation</li>
                    <li>Technical issues and system feedback</li>
                </ul>

                <Link href="/faq" className="btn-primary mt-6">
                    View FAQs
                </Link>
            </section>
        </InformationPage>
    );
}