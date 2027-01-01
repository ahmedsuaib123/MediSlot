import type { Metadata } from "next";
import type { ReactNode } from "react";

export const metadata: Metadata = {
    title: "Find Doctors",
    description: "Find healthcare specialists, compare consultation fees, check availability and book appointments with MediSlot.",
    alternates: {
        canonical: "/doctors",
    },
    openGraph: {
        title: "Find Doctors | MediSlot",
        description: "Find the right doctor and book your appointment online.",
        type: "website",
    },
};

export default function DoctorsLayout({ children }: { children: ReactNode }) {
    return children;
}