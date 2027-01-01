import type { Metadata } from "next";
import localFont from "next/font/local";
import { Suspense, type ReactNode } from "react";
import Navbar from "@/custom_components/Navbar";
import Footer from "@/custom_components/Footer";
import "./globals.css";

const inter = localFont({
    src: "./fonts/Inter.woff2",
    weight: "100 900",
    style: "normal",
    display: "swap",
    fallback: ["Arial", "Helvetica", "sans-serif"]
});

const siteUrl =
    process.env.NEXT_PUBLIC_SITE_URL || "http://localhost:4000";

export const metadata: Metadata = {
    metadataBase: new URL(siteUrl),
    title: {
        default: "MediSlot | Hospital Appointment Booking System",
        template: "%s | MediSlot"
    },
    description:
        "Find trusted healthcare professionals, check doctor availability and book hospital appointments online with MediSlot.",
    applicationName: "MediSlot",
    keywords: [
        "MediSlot",
        "Hospital Appointment Booking",
        "Doctor Appointment",
        "Online Doctor Booking",
        "Healthcare",
        "Doctor Availability",
        "Bangladesh"
    ],
    authors: [{ name: "MediSlot Team" }],
    creator: "MediSlot Team",
    publisher: "MediSlot",
    robots: {
        index: true,
        follow: true
    },
    openGraph: {
        type: "website",
        locale: "en_US",
        siteName: "MediSlot",
        title: "MediSlot | Hospital Appointment Booking System",
        description:
            "Find the right doctor and book your appointment online with MediSlot."
    },
    twitter: {
        card: "summary",
        title: "MediSlot | Hospital Appointment Booking System",
        description:
            "Find trusted doctors and book healthcare appointments online."
    },
    manifest: "/manifest.webmanifest"
};

const themeScript = `
    (function () {
        var theme = "system";

        try {
            var saved = localStorage.getItem("medislot-theme");

            if (saved === "light" || saved === "dark") {
                theme = saved;
            }
        } catch {}

        var isDark =
            theme === "dark" ||
            (theme === "system" &&
                window.matchMedia("(prefers-color-scheme: dark)").matches);

        document.documentElement.classList.toggle("dark", isDark);
        document.documentElement.dataset.theme = theme;
    })();
`;

export default function RootLayout(
    { children }: { children: ReactNode }
) {
    return (
        <html lang="en" suppressHydrationWarning>
            <head>
                <script
                    dangerouslySetInnerHTML={{ __html: themeScript }}
                />
            </head>

            <body
                className="flex min-h-screen flex-col"
                style={{ fontFamily: inter.style.fontFamily }}
            >
                <Suspense fallback={null}>
                    <Navbar />
                </Suspense>

                <div className="flex-1">
                    {children}
                </div>

                <Suspense fallback={null}>
                    <Footer />
                </Suspense>
            </body>
        </html>
    );
}