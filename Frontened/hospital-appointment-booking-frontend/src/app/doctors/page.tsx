import { Suspense } from "react";
import type { Metadata } from "next";
import { connection } from "next/server";
import DoctorsListing from "@/custom_components/DoctorsListing";
import {
    getAllDoctors,
    getAvailableSlots,
} from "@/services/doctors";

export const metadata: Metadata = {
    title: "Find Doctors | MediSlot",
    description: "Search and browse doctors on MediSlot.",
};

// Bangladesh Timezone
function getDhakaDays() {
    const parts = new Intl.DateTimeFormat("en-GB", {
        timeZone: "Asia/Dhaka",
        year: "numeric",
        month: "2-digit",
        day: "2-digit",
    }).formatToParts(new Date());

    const value = (type: string) =>
        parts.find(part => part.type === type)?.value || "";

    const today = `${value("year")}-${value("month")}-${value("day")}`;

    const date = new Date(`${today}T00:00:00Z`);
    date.setUTCDate(date.getUTCDate() + 1);

    return {
        today,
        tomorrow: date.toISOString().slice(0, 10),
    };
}

// Load Doctors and Available Slots
async function loadDoctors() {
    try {
        const [doctors, slots] = await Promise.all([
            getAllDoctors(),
            getAvailableSlots(),
        ]);

        const publicDoctors = doctors.map(doctor => ({
            ...doctor,
            availableSlots: slots.filter(
                slot =>
                    slot.doctorid === doctor.doctorid &&
                    slot.status === "AVAILABLE"
            ),
        }));

        return {
            doctors: publicDoctors,
            ...getDhakaDays(),
        };
    } catch {
        return null;
    }
}

// Server-Side API Fetching
async function DoctorsContent() {
    await connection();

    const data = await loadDoctors();

    if (!data) {
        return (
            <main className="mx-auto max-w-4xl p-8 text-center">
                <div
                    role="alert"
                    className="rounded-xl border border-line bg-surface p-8"
                >
                    <h1 className="text-xl font-bold text-heading">
                        Unable to load doctors
                    </h1>

                    <p className="mt-2 text-sm text-muted">
                        Check your backend connection and try again.
                    </p>

                    <form action="/doctors" method="get">
                        <button type="submit" className="btn-primary mt-5">
                            Try Again
                        </button>
                    </form>
                </div>
            </main>
        );
    }

    return (
        <DoctorsListing
            doctors={data.doctors}
            today={data.today}
            tomorrow={data.tomorrow}
        />
    );
}

// Doctors Page
export default function DoctorsPage() {
    return (
        <Suspense
            fallback={
                <main className="mx-auto max-w-[1440px] px-6 pb-12">
                    <p className="mb-5 text-sm text-muted">
                        Loading doctors...
                    </p>

                    {[1, 2, 3].map(id => (
                        <div
                            key={id}
                            className="mb-4 h-40 animate-pulse rounded-xl bg-surface"
                        />
                    ))}
                </main>
            }
        >
            <DoctorsContent />
        </Suspense>
    );
}