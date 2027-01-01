"use client";

import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useEffect, useRef, useState, useTransition } from "react";
import ConfirmDialog from "@/custom_components/ConfirmDialog";
import type { Appointment } from "@/types/appointment";

export type AdminAppointment = Pick<
    Appointment,
    "id" | "patientId" | "slotId" | "consultationFee" | "status"
> & {
    patientName: string;
    doctorId: number | null;
    doctorName: string | null;
    specialization: string | null;
    slotDate: string;
    startTime: string;
    endTime: string;
};

type Props = {
    items: AdminAppointment[];
    q: string;
    status: string;
    from: string;
    to: string;
    page: number;
    total: number;
    totalPages: number;
    filterError?: string;
};

type AdminAction = "cancel" | "complete";

type Confirmation = {
    appointment: AdminAppointment;
    action: AdminAction;
};

const labels = {
    BOOKED: "Booked",
    COMPLETED: "Completed",
    CANCELLED: "Cancelled",
    NO_SHOW: "No show"
};

const colors = {
    BOOKED: "bg-hero text-teal-700",
    COMPLETED: "bg-emerald-50 text-emerald-800",
    CANCELLED: "bg-red-50 text-red-700",
    NO_SHOW: "bg-amber-50 text-amber-800"
};

const inputClass =
    "mt-2 w-full rounded-lg border border-line bg-page px-3 py-3 font-normal";

// Format Date
function dateLabel(date: string) {
    return new Date(date + "T00:00:00Z").toLocaleDateString("en-GB", {
        day: "numeric",
        month: "short",
        year: "numeric",
        timeZone: "UTC"
    });
}

// Format Time
function timeLabel(time: string) {
    const [h, m] = time.split(":");
    const hour = Number(h);
    return `${hour % 12 || 12}:${m} ${hour >= 12 ? "PM" : "AM"}`;
}

// Check Appointment Start Time
function hasStarted(appointment: AdminAppointment, now: number) {
    const start = Date.parse(
        `${appointment.slotDate}T${appointment.startTime.slice(0, 5)}:00+06:00`
    );

    return Number.isFinite(start) && start <= now;
}

export default function AdminAppointments({
    items,
    q,
    status,
    from,
    to,
    page,
    total,
    totalPages,
    filterError
}: Props) {
    const router = useRouter();
    const searchParams = useSearchParams();
    const lock = useRef(false);

    const [now, setNow] = useState(0);
    const [busyId, setBusyId] = useState<number | null>(null);
    const [pending, startTransition] = useTransition();
    const [confirmation, setConfirmation] = useState<Confirmation | null>(null);

    const [feedback, setFeedback] = useState<{
        error: boolean;
        message: string;
    } | null>(null);

    const disabled = busyId !== null || pending;

    // Selected Notification Appointment
    const appointmentParam = searchParams.get("appointmentId");
    const notificationMode = appointmentParam !== null;

    const appointmentId =
        appointmentParam && /^[1-9]\d*$/.test(appointmentParam)
            ? Number(appointmentParam)
            : NaN;

    const filtered = notificationMode
        ? Number.isSafeInteger(appointmentId)
            ? items.filter(a => Number(a.id) === appointmentId)
            : []
        : items;

    // Update Current Time
    useEffect(() => {
        const first = window.setTimeout(() => setNow(Date.now()), 0);
        const timer = window.setInterval(() => setNow(Date.now()), 15000);

        return () => {
            window.clearTimeout(first);
            window.clearInterval(timer);
        };
    }, []);

    // Pagination URL
    function pageHref(n: number) {
        const params = new URLSearchParams({
            page: String(n),
            q,
            status,
            from,
            to
        });

        return "/admin/appointments?" + params.toString();
    }

    // Open Confirmation Dialog
    function requestUpdate(
        appointment: AdminAppointment,
        action: AdminAction
    ) {
        if (
            lock.current ||
            disabled ||
            appointment.status !== "BOOKED" ||
            !appointment.doctorId
        ) {
            return;
        }

        if (
            action === "complete" &&
            !hasStarted(appointment, now)
        ) {
            return;
        }

        setFeedback(null);
        setConfirmation({ appointment, action });
    }

    // Update Appointment
    async function confirmUpdate() {
        if (!confirmation || lock.current || disabled) {
            return;
        }

        const { appointment, action } = confirmation;
        const current = items.find(a => a.id === appointment.id);

        if (
            !current ||
            current.status !== "BOOKED" ||
            !current.doctorId
        ) {
            setConfirmation(null);
            setFeedback({
                error: true,
                message: "This appointment is no longer available for update."
            });
            return;
        }

        if (
            action === "complete" &&
            !hasStarted(current, Date.now())
        ) {
            setConfirmation(null);
            setFeedback({
                error: true,
                message: "The appointment has not started yet."
            });
            return;
        }

        lock.current = true;
        setBusyId(appointment.id);
        setFeedback(null);

        try {
            const response = await fetch("/api/admin/appointments", {
                method: "PATCH",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({
                    id: Number(appointment.id),
                    action
                })
            });

            const data = await response.json().catch(() => null);

            if (!response.ok || typeof data?.message !== "string") {
                throw new Error(
                    data?.message || "Unable to update appointment."
                );
            }

            setFeedback({
                error: false,
                message: data.message
            });
        } catch (error) {
            setFeedback({
                error: true,
                message: error instanceof Error
                    ? error.message
                    : "Unable to confirm appointment update."
            });
        } finally {
            setConfirmation(null);
            setBusyId(null);
            lock.current = false;

            startTransition(() => {
                router.refresh();
            });
        }
    }

    return (
        <section className="rounded-2xl border border-line bg-surface p-5 sm:p-6">

            {/* Notification Appointment Header */}
            {notificationMode && (
                <div className="flex flex-wrap items-center justify-between gap-3">
                    <h2 className="text-xl font-bold text-heading">
                        Appointment details
                    </h2>
                    <Link
                        href="/admin/appointments"
                        className="text-sm font-semibold text-brand hover:underline"
                    >
                        ← View all appointments
                    </Link>
                </div>
            )}

            {/* Search and Filters */}
            {!notificationMode && (
                <form
                    action="/admin/appointments"
                    method="get"
                    className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4"
                >
                    <label className="text-sm font-semibold text-heading">
                        Search appointments
                        <input
                            name="q"
                            defaultValue={q}
                            maxLength={100}
                            placeholder="Patient, doctor or booking ID"
                            className={inputClass}
                        />
                    </label>

                    <label className="text-sm font-semibold text-heading">
                        Status
                        <select
                            name="status"
                            defaultValue={status}
                            className={inputClass}
                        >
                            <option value="">All statuses</option>
                            {Object.entries(labels).map(([value, label]) => (
                                <option key={value} value={value}>
                                    {label}
                                </option>
                            ))}
                        </select>
                    </label>

                    <label className="text-sm font-semibold text-heading">
                        From date
                        <input
                            type="date"
                            name="from"
                            defaultValue={from}
                            className={inputClass}
                        />
                    </label>

                    <label className="text-sm font-semibold text-heading">
                        To date
                        <input
                            type="date"
                            name="to"
                            defaultValue={to}
                            className={inputClass}
                        />
                    </label>

                    <div className="flex gap-2 sm:col-span-2 xl:col-span-4">
                        <button type="submit" className="btn-primary">
                            Search
                        </button>
                        <Link href="/admin/appointments" className="btn-secondary">
                            Clear
                        </Link>
                    </div>
                </form>
            )}

            {/* Result Count */}
            <div className="my-5 flex flex-wrap items-center justify-between gap-2 text-sm text-muted">
                <span>
                    {notificationMode
                        ? `${filtered.length} matching appointment`
                        : `${total} matching appointments`}
                </span>
                <span>Bangladesh time</span>
            </div>

            {/* Feedback */}
            {(filterError || feedback) && (
                <p
                    role={filterError || feedback?.error ? "alert" : "status"}
                    className={`mb-4 rounded-lg p-3 text-sm ${
                        filterError || feedback?.error
                            ? "bg-red-50 text-red-700"
                            : "bg-emerald-50 text-emerald-800"
                    }`}
                >
                    {filterError || feedback?.message}
                </p>
            )}

            {/* Empty State */}
            {!filterError && !filtered.length && (
                <p className="py-6 text-sm text-muted">
                    {notificationMode
                        ? "This appointment is unavailable."
                        : "No appointments found."}
                </p>
            )}

            {/* Appointment Records */}
            <div className="space-y-4">
                {filtered.map(a => {
                    const started = hasStarted(a, now);

                    return (
                        <article
                            key={a.id}
                            className="rounded-xl border border-line bg-page p-4 sm:p-5"
                        >
                            <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-[1fr_1fr_1fr_auto]">

                                {/* Patient */}
                                <div className="min-w-0">
                                    <p className="text-xs text-muted">
                                        PATIENT
                                    </p>
                                    <h2 className="mt-1 break-words font-bold text-heading">
                                        {a.patientName}
                                    </h2>
                                    <p className="mt-1 text-xs text-muted">
                                        Booking #{a.id}
                                    </p>
                                </div>

                                {/* Doctor */}
                                <div className="min-w-0">
                                    <p className="text-xs text-muted">
                                        DOCTOR
                                    </p>
                                    <p className="mt-1 break-words font-semibold text-heading">
                                        {a.doctorName || "Doctor unavailable"}
                                    </p>
                                    <p className="mt-1 text-xs text-muted">
                                        {a.specialization || "—"}
                                    </p>
                                </div>

                                {/* Date and Time */}
                                <div>
                                    <p className="text-xs text-muted">
                                        DATE & TIME
                                    </p>
                                    <p className="mt-1 font-semibold text-heading">
                                        {dateLabel(a.slotDate)}
                                    </p>
                                    <p className="mt-1 text-xs text-muted">
                                        {timeLabel(a.startTime)}
                                        {" – "}
                                        {timeLabel(a.endTime)}
                                    </p>
                                </div>

                                {/* Status and Fee */}
                                <div>
                                    <span className={`inline-block rounded-full px-3 py-1 text-xs font-semibold ${colors[a.status]}`}>
                                        {labels[a.status]}
                                    </span>
                                    <p className="mt-2 text-sm font-semibold text-heading">
                                        ৳{Number(a.consultationFee).toLocaleString("en-US")}
                                    </p>
                                </div>
                            </div>

                            {/* Appointment Details */}
                            <details
                                key={`${a.id}-${notificationMode}`}
                                open={notificationMode ? true : undefined}
                                className="mt-4 border-t border-line pt-3"
                            >
                                <summary className="cursor-pointer text-sm font-semibold text-brand">
                                    View details
                                </summary>

                                <div className="mt-3 grid gap-2 text-sm sm:grid-cols-3">
                                    <p>
                                        <strong>Patient ID:</strong> #{a.patientId}
                                    </p>
                                    <p>
                                        <strong>Doctor ID:</strong>{" "}
                                        {a.doctorId === null ? "—" : `#${a.doctorId}`}
                                    </p>
                                    <p>
                                        <strong>Slot ID:</strong> #{a.slotId}
                                    </p>
                                </div>

                                {a.status === "BOOKED" && (
                                    <>
                                        <div className="mt-4 flex flex-wrap gap-3">
                                            <button
                                                type="button"
                                                className="btn-primary"
                                                disabled={disabled || !a.doctorId || !started}
                                                onClick={() => requestUpdate(a, "complete")}
                                            >
                                                Mark completed
                                            </button>

                                            <button
                                                type="button"
                                                disabled={disabled || !a.doctorId}
                                                className="rounded-lg border border-red-200 px-4 py-3 text-sm font-semibold text-red-700 disabled:opacity-50"
                                                onClick={() => requestUpdate(a, "cancel")}
                                            >
                                                Cancel appointment
                                            </button>
                                        </div>

                                        {now > 0 && !started && (
                                            <p className="mt-3 text-xs text-muted">
                                                Complete becomes available when the appointment starts.
                                            </p>
                                        )}

                                        {busyId === a.id && (
                                            <p role="status" className="mt-3 text-sm text-muted">
                                                Updating appointment...
                                            </p>
                                        )}
                                    </>
                                )}
                            </details>
                        </article>
                    );
                })}
            </div>

            {/* Pagination */}
            {!notificationMode && !filterError && (
                <div className="mt-5 flex flex-wrap items-center justify-between gap-3 border-t border-line pt-4">
                    <span className="text-sm text-muted">
                        Page {page} of {Math.max(1, totalPages)}
                    </span>
                    <div className="flex gap-2">
                        {page > 1 && (
                            <Link className="btn-secondary" href={pageHref(page - 1)}>
                                Previous
                            </Link>
                        )}
                        {page < totalPages && (
                            <Link className="btn-secondary" href={pageHref(page + 1)}>
                                Next
                            </Link>
                        )}
                    </div>
                </div>
            )}

            {/* Confirmation Dialog */}
            <ConfirmDialog
                open={confirmation !== null}
                title={
                    confirmation?.action === "complete"
                        ? "Complete appointment?"
                        : "Cancel appointment?"
                }
                description={
                    confirmation
                        ? confirmation.action === "complete"
                            ? `Confirm that appointment #${confirmation.appointment.id} for ${confirmation.appointment.patientName} has been completed.`
                            : `Are you sure you want to cancel appointment #${confirmation.appointment.id} for ${confirmation.appointment.patientName}?`
                        : ""
                }
                confirmLabel={
                    confirmation?.action === "complete"
                        ? "Mark completed"
                        : "Cancel appointment"
                }
                cancelLabel={
                    confirmation?.action === "complete"
                        ? "Go back"
                        : "Keep appointment"
                }
                loadingLabel="Updating..."
                loading={busyId !== null}
                onClose={() => {
                    if (!lock.current) {
                        setConfirmation(null);
                    }
                }}
                onConfirm={() => void confirmUpdate()}
            />
        </section>
    );
}