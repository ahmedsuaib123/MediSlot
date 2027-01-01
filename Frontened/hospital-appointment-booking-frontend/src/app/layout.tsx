import type { Metadata } from "next";

import {
  Suspense,
  type ReactNode,
} from "react";

import Navbar from "@/custom_components/Navbar";

import "./globals.css";

export const metadata: Metadata = {
  title: "MediSlot | Hospital Appointment Booking System",
  description:
    "Find doctors and book healthcare appointments with MediSlot.",
};

export default function RootLayout({
  children,
}: {
  children: ReactNode;
}) {
  return (
    <html lang="en">
      <body>
        <Suspense fallback={null}>
          <Navbar />
        </Suspense>

        {children}
      </body>
    </html>
  );
}