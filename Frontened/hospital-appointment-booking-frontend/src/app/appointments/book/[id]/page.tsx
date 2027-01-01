import axios from "axios";
import Link from "next/link";
import { Suspense } from "react";
import { cookies } from "next/headers";
import { notFound } from "next/navigation";
import BookingForm from "@/custom_components/BookingForm";
import {
    getPublicDoctorById,
    getDoctorAvailableSlots
} from "@/services/doctors";
import type { AuthMeResponse } from "@/types/auth";

type BookingPageProps = {
    params: Promise<{
        id: string;
    }>;
};

// Load Booking Information
async function loadBookingData(
    doctorId: number,
    token?: string
) {
    try {
        let account: AuthMeResponse["account"] | null = null;

        // Verify Logged-in Account
        if (token) {
            try {
                const response = await axios.get<AuthMeResponse>(
                    `${process.env.API_URL || "http://localhost:3000"}/auth/me`,
                    {
                        headers: {
                            Authorization: `Bearer ${token}`
                        },
                        timeout: 15000,
                        maxRedirects: 0
                    }
                );

                account = response.data.account;
            } catch (error) {
                if (
                    !axios.isAxiosError(error) ||
                    error.response?.status !== 401
                ) {
                    throw error;
                }
            }
        }

        // Unauthenticated User
        if (!account) {
            return {
                status: "unauthenticated"
            } as const;
        }

        // Role and Account Validation
        if (
            account.role !== "PATIENT" ||
            !account.isActive ||
            !account.isEmailVerified
        ) {
            return {
                status: "forbidden"
            } as const;
        }

        // Get Doctor and Available Slots
        const [doctor, slots] = await Promise.all([
            getPublicDoctorById(doctorId),
            getDoctorAvailableSlots(doctorId)
        ]);

        if (!doctor) {
            return {
                status: "not-found"
            } as const;
        }

        return {
            status: "success",
            doctor,
            slots: slots.filter(
                slot => slot.status === "AVAILABLE"
            )
        } as const;

    } catch {
        return {
            status: "error"
        } as const;
    }
}

// Booking Content
async function BookingContent({
    params
}: BookingPageProps) {
    const { id } = await params;
    const doctorId = Number(id);

    // Validate Doctor ID
    if (
        !/^[1-9]\d*$/.test(id) ||
        !Number.isSafeInteger(doctorId)
    ) {
        notFound();
    }

    // Read Session Cookie
    const token = (await cookies())
        .get("medislot_session")?.value;

    const result = await loadBookingData(doctorId, token);

    // User Is Not Logged In
    if (result.status === "unauthenticated") {
        return (
            <main className="mx-auto max-w-2xl p-6">
                <section className="rounded-2xl border border-line bg-surface p-8">
                    <h1 className="text-2xl font-bold text-heading">
                        Login to book an appointment
                    </h1>

                    <p className="mt-3 text-muted">
                        Sign in as a patient, then return
                        to this doctor profile.
                    </p>

                    <div className="mt-6 flex flex-wrap gap-3">
                        <Link href="/login" className="btn-primary">
                            Login
                        </Link>

                        <Link href="/register" className="btn-secondary">
                            Register
                        </Link>

                        <Link
                            href={`/doctors/${doctorId}`}
                            className="btn-secondary"
                        >
                            Back to doctor
                        </Link>
                    </div>
                </section>
            </main>
        );
    }

    // Patient Access Required
    if (result.status === "forbidden") {
        return (
            <main className="mx-auto max-w-2xl p-6">
                <section className="rounded-2xl border border-line bg-surface p-8">
                    <h1 className="text-2xl font-bold text-heading">
                        Patient access required
                    </h1>

                    <p className="mt-3 text-muted">
                        Only active, verified patient accounts
                        can book appointments.
                    </p>

                    <Link
                        href="/account"
                        className="btn-primary mt-6"
                    >
                        My Account
                    </Link>
                </section>
            </main>
        );
    }

    // Doctor Not Found
    if (result.status === "not-found") {
        notFound();
    }

    // API Error
    if (result.status === "error") {
        return (
            <main className="mx-auto max-w-2xl p-6">
                <div
                    role="alert"
                    className="rounded-2xl border border-line bg-surface p-8"
                >
                    <h1 className="text-xl font-bold text-heading">
                        Unable to load booking page
                    </h1>

                    <p className="mt-3 text-muted">
                        Check the backend connection and try again.
                    </p>

                    <form
                        action={`/appointments/book/${doctorId}`}
                        method="get"
                    >
                        <button
                            type="submit"
                            className="btn-primary mt-5"
                        >
                            Try again
                        </button>
                    </form>
                </div>
            </main>
        );
    }

    // Appointment Booking Form
    return (
        <BookingForm
            doctor={result.doctor}
            slots={result.slots}
        />
    );
}

// Booking Page
export default function BookingPage(
    props: BookingPageProps
) {
    return (
        <Suspense
            fallback={
                <main className="mx-auto max-w-[1440px] p-6">
                    <p className="mb-4 text-muted">
                        Loading appointment details...
                    </p>

                    <div className="h-64 animate-pulse rounded-2xl bg-surface" />
                </main>
            }
        >
            <BookingContent {...props} />
        </Suspense>
    );
}