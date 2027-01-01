import axios from "axios";
import Link from "next/link";
import { Suspense } from "react";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { connection } from "next/server";
import PatientWorkspace from "@/custom_components/PatientWorkspace";
import type { AuthMeResponse } from "@/types/auth";
import type { Doctor, DoctorSlot } from "@/types/doctor";
import type { Appointment, PatientAppointment } from "@/types/appointment";

const backend = axios.create({
    baseURL: process.env.API_URL || "http://localhost:3000",
    timeout: 15000,
    maxRedirects: 0
});

type PatientPageProps = {
    view: "dashboard" | "appointments";
};

// Get Current Request Time
async function getRequestTime() {
    await connection();
    return Date.now();
}

// Load Patient Information and Appointments
async function PatientContent({ view }: PatientPageProps) {
    const token = (await cookies()).get("medislot_session")?.value;

    if (!token) {
        redirect("/login");
    }

    const headers = {
        Authorization: `Bearer ${token}`
    };

    let account: AuthMeResponse["account"] | null = null;
    let appointments: PatientAppointment[] = [];

    const pageUrl =
        view === "dashboard"
            ? "/patient/dashboard"
            : "/patient/appointments";

    try {
        // Get Logged-in User
        const meResponse = await backend.get<AuthMeResponse>(
            "/auth/me",
            { headers }
        );

        account = meResponse.data.account;

        if (account.role === "PATIENT") {
            // Get Patient Appointments
            const appointmentResponse = await backend.get<Appointment[]>(
                "/appointments/my",
                { headers }
            );

            const appointmentList = appointmentResponse.data;

            if (!Array.isArray(appointmentList)) {
                throw new Error("Invalid appointment response.");
            }

            if (appointmentList.length > 0) {
                // Get All Slots and Doctors
                const [slotResponse, doctorResponse] = await Promise.all([
                    backend.get<DoctorSlot[] | string>("/slots"),
                    backend.get<Doctor[]>("/doctors")
                ]);

                const slots = slotResponse.data;
                const doctors = doctorResponse.data;

                if (
                    !Array.isArray(slots) ||
                    !Array.isArray(doctors)
                ) {
                    throw new Error("Unable to load appointment details.");
                }

                // Map Appointment, Slot and Doctor Information
                appointments = appointmentList.map(appointment => {
                    const slot = slots.find(
                        s => Number(s.slotid) === Number(appointment.slotId)
                    );

                    if (!slot) {
                        throw new Error("Appointment slot not found.");
                    }

                    const doctor = doctors.find(
                        d => Number(d.doctorid) === Number(slot.doctorid)
                    );

                    // Normalize Date and Time
                    const slotDate = String(slot.slotDate)
                        .trim()
                        .slice(0, 10);

                    const startTime = String(slot.start_time)
                        .trim()
                        .slice(0, 8);

                    const endTime = String(slot.end_time)
                        .trim()
                        .slice(0, 8);

                    const startTimestamp = Date.parse(
                        `${slotDate}T${startTime}+06:00`
                    );

                    const endTimestamp = Date.parse(
                        `${slotDate}T${endTime}+06:00`
                    );

                    if (
                        !Number.isFinite(startTimestamp) ||
                        !Number.isFinite(endTimestamp)
                    ) {
                        throw new Error("Invalid appointment date or time.");
                    }

                    return {
                        ...appointment,
                        doctorId: Number(slot.doctorid),
                        doctorName:
                            doctor?.fullname ||
                            slot.doctorname ||
                            "Doctor",
                        specialization:
                            doctor?.specialization ||
                            "Specialization unavailable",
                        slotDate,
                        startTime,
                        endTime
                    };
                });
            }
        }
    } catch (error) {
        if (
            axios.isAxiosError(error) &&
            error.response?.status === 401
        ) {
            redirect("/login");
        }

        console.error(
            "Patient appointments error:",
            axios.isAxiosError(error)
                ? error.response?.status ?? error.message
                : error instanceof Error
                    ? error.message
                    : "Unknown error"
        );

        return (
            <main className="mx-auto max-w-4xl px-6 py-12">
                <section className="rounded-2xl border border-line bg-surface p-8">
                    <h1 className="text-2xl font-bold text-heading">
                        Unable to load appointments
                    </h1>

                    <p className="mt-3 text-sm text-muted">
                        Appointment information could not be loaded.
                        Please try again.
                    </p>

                    <div className="mt-5 flex flex-wrap gap-3">
                        <form action={pageUrl} method="get">
                            <button type="submit" className="btn-primary">
                                Try again
                            </button>
                        </form>

                        <Link href="/" className="btn-secondary">
                            Back to Home
                        </Link>
                    </div>
                </section>
            </main>
        );
    }

    // Role Validation
    if (!account) {
        redirect("/login");
    }

    if (account.role !== "PATIENT") {
        redirect("/account");
    }

    const now = await getRequestTime();

    return (
        <PatientWorkspace
            view={view}
            name={account.fullname}
            appointments={appointments}
            now={now}
        />
    );
}

// Main Patient Page
export function PatientPage({ view }: PatientPageProps) {
    return (
        <Suspense
            fallback={
                <p className="p-10 text-center text-muted">
                    Loading appointments...
                </p>
            }
        >
            <PatientContent view={view} />
        </Suspense>
    );
}

export default PatientPage;