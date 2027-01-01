"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { siteInfo } from "@/data/site-info";

const authPages = [
    "/login",
    "/register",
    "/verify-email",
    "/forgot-password",
    "/reset-password"
];

const quickLinks = [
    { name: "Home", href: "/" },
    { name: "Find Doctors", href: "/doctors" },
    { name: "About Us", href: "/about" }
];

const supportLinks = [
    { name: "Frequently Asked Questions", href: "/faq" },
    { name: "Contact Us", href: "/contact" }
];

export default function Footer() {
    const pathname = usePathname();

    if (authPages.includes(pathname)) {
        return null;
    }

    return (
        <footer className="bg-heading text-white">
            <div className="mx-auto max-w-[1440px] px-5 py-12 sm:px-8 lg:px-[60px]">

                <div className="grid grid-cols-1 gap-10 sm:grid-cols-2 lg:grid-cols-4">

                    {/* Brand Information */}

                    <div>
                        <Link
                            href="/"
                            className="flex items-center gap-3 text-xl font-bold"
                        >
                            <span className="text-2xl text-accent">
                                ✚
                            </span>

                            MediSlot
                        </Link>

                        <p className="mt-4 text-sm leading-7 text-white/80">
                            Simplifying healthcare appointment booking
                            and management through technology.
                        </p>

                        <p className="mt-3 text-xs text-white/70">
                            Hospital Appointment Booking System
                        </p>
                    </div>

                    {/* Quick Links */}

                    <div>
                        <h2 className="mb-5 font-semibold">
                            Quick Links
                        </h2>

                        <div className="flex flex-col items-start gap-3 text-sm text-white/80">
                            {quickLinks.map(link => (
                                <Link
                                    key={link.href}
                                    href={link.href}
                                    className="hover:text-white hover:underline"
                                >
                                    {link.name}
                                </Link>
                            ))}
                        </div>
                    </div>

                    {/* Patient Support */}

                    <div>
                        <h2 className="mb-5 font-semibold">
                            Patient Support
                        </h2>

                        <div className="flex flex-col items-start gap-3 text-sm text-white/80">
                            {supportLinks.map(link => (
                                <Link
                                    key={link.href}
                                    href={link.href}
                                    className="hover:text-white hover:underline"
                                >
                                    {link.name}
                                </Link>
                            ))}
                        </div>
                    </div>

                    {/* Contact Information */}

                    <div>
                        <h2 className="mb-5 font-semibold">
                            Contact Information
                        </h2>

                        <div className="space-y-3 text-sm leading-6 text-white/80">

                            {siteInfo.email && (
                                <a
                                    href={`mailto:${siteInfo.email}`}
                                    className="block break-all hover:text-white"
                                >
                                    {siteInfo.email}
                                </a>
                            )}

                            {siteInfo.phone && (
                                <a
                                    href={`tel:${siteInfo.phone.replace(/[^\d+]/g, "")}`}
                                    className="block hover:text-white"
                                >
                                    {siteInfo.phone}
                                </a>
                            )}

                            {siteInfo.address && (
                                <p>{siteInfo.address}</p>
                            )}

                            <Link
                                href="/contact"
                                className="inline-block hover:text-white hover:underline"
                            >
                                Contact Details
                            </Link>

                        </div>
                    </div>
                </div>

                {/* Bottom Footer */}

                <div className="mt-10 flex flex-col items-center justify-between gap-4 border-t border-white/20 pt-6 text-xs text-white/70 sm:flex-row">

                    <p>
                        © 2026 MediSlot. All rights reserved.
                    </p>

                    <div className="flex flex-wrap justify-center gap-5">
                        <Link href="/privacy" className="hover:text-white">
                            Privacy Policy
                        </Link>

                        <Link href="/terms" className="hover:text-white">
                            Terms of Service
                        </Link>
                    </div>

                </div>
            </div>
        </footer>
    );
}