"use client";

import { useEffect, useRef, useState, useTransition } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import useFormReady from "@/custom_components/useFormReady";
import ConfirmDialog from "@/custom_components/ConfirmDialog";
import { getApiError } from "@/services/auth";
import {
    updateDoctorAppointment,
    type AppointmentAction
} from "@/services/doctor-appointments";
import type { DoctorAppointment } from "@/types/doctor-workspace";

type Props = {
    items: DoctorAppointment[];
    initialNow: number;
};

type Confirmation = {
    appointment: DoctorAppointment;
    action: AppointmentAction;
};

const tabs = [
    "All",
    "Upcoming",
    "Started",
    "Completed",
    "Cancelled",
    "No show"
] as const;

type Tab = typeof tabs[number];

// Appointment Status Filter
function getAppointmentTab(
    appointment: DoctorAppointment,
    now: number
): Tab {
    switch (appointment.status) {
        case "COMPLETED":
            return "Completed";
        case "CANCELLED":
            return "Cancelled";
        case "NO_SHOW":
            return "No show";
        case "BOOKED":
            return appointment.startAt > now
                ? "Upcoming"
                : "Started";
        default:
            return "All";
    }
}

function matches(
    appointment: DoctorAppointment,
    tab: Tab,
    now: number
) {
    return tab === "All" ||
        getAppointmentTab(appointment, now) === tab;
}

// Format Date
function dateLabel(date: string) {
    return new Intl.DateTimeFormat("en-GB", {
        day: "numeric",
        month: "short",
        year: "numeric",
        timeZone: "UTC"
    }).format(new Date(`${date}T00:00:00Z`));
}

// Format Time
function timeLabel(time: string) {
    const [h, m] = time.split(":");
    const hour = Number(h);
    return `${hour % 12 || 12}:${m} ${hour >= 12 ? "PM" : "AM"}`;
}

export default function DoctorAppointments({
    items,
    initialNow
}: Props) {
    const router = useRouter();
    const searchParams = useSearchParams();
    const ready = useFormReady();
    const lock = useRef(false);

    const [pending, startTransition] = useTransition();
    const [tab, setTab] = useState<Tab>("All");
    const [now, setNow] = useState(initialNow);
    const [busyId, setBusyId] = useState<number | null>(null);
    const [message, setMessage] = useState("");
    const [error, setError] = useState("");
    const [confirmation, setConfirmation] = useState<Confirmation | null>(null);

    // Notification Appointment
    const appointmentParam = searchParams.get("appointmentId");
    const notificationMode = appointmentParam !== null;

    const appointmentId =
        appointmentParam && /^[1-9]\d*$/.test(appointmentParam)
            ? Number(appointmentParam)
            : NaN;

    const selectedAppointment =
        Number.isSafeInteger(appointmentId)
            ? items.find(a => a.id === appointmentId)
            : undefined;

    const activeTab = selectedAppointment
        ? getAppointmentTab(selectedAppointment, now)
        : tab;

    const filtered = notificationMode
        ? selectedAppointment
            ? [selectedAppointment]
            : []
        : items.filter(a => matches(a, tab, now));

    // Update Current Time
    useEffect(() => {
        const timer = window.setInterval(
            () => setNow(Date.now()),
            15000
        );

        return () => window.clearInterval(timer);
    }, []);

    const disabled = !ready || pending || busyId !== null;

    // Change Appointment Tab
    function changeTab(value: Tab) {
        setTab(value);

        if (notificationMode) {
            router.replace("/doctor/appointments", {
                scroll: false
            });
        }
    }

    // Open Confirmation Dialog
    function requestUpdate(
        appointment: DoctorAppointment,
        action: AppointmentAction
    ) {
        if (
            lock.current ||
            disabled ||
            appointment.status !== "BOOKED"
        ) {
            return;
        }

        if (
            action !== "cancel" &&
            appointment.startAt > now
        ) {
            return;
        }

        setMessage("");
        setError("");
        setConfirmation({ appointment, action });
    }

    // Update Appointment Status
    async function confirmUpdate() {
        if (!confirmation || lock.current || disabled) {
            return;
        }

        const { appointment, action } = confirmation;
        const current = items.find(a => a.id === appointment.id);

        if (!current || current.status !== "BOOKED") {
            setConfirmation(null);
            setError("This appointment is no longer available for update.");
            return;
        }

        if (
            action !== "cancel" &&
            current.startAt > Date.now()
        ) {
            setConfirmation(null);
            setError("The appointment has not started yet.");
            return;
        }

        lock.current = true;
        setBusyId(appointment.id);
        setMessage("");
        setError("");

        try {
            const result = await updateDoctorAppointment(
                appointment.id,
                action
            );

            setMessage(result.message);
        } catch (error) {
            setError(getApiError(error));
        } finally {
            setConfirmation(null);
            setBusyId(null);
            lock.current = false;

            startTransition(() => {
                router.refresh();
            });
        }
    }

    // Confirmation Dialog Content
    const action = confirmation?.action;
    const patient = confirmation?.appointment.patientName ||
        `Patient #${confirmation?.appointment.patientId}`;

    const dialogTitle =
        action === "complete"
            ? "Complete appointment?"
            : action === "no-show"
                ? "Mark as no show?"
                : "Cancel appointment?";

    const dialogDescription =
        action === "complete"
            ? `Confirm that the consultation with ${patient} has been completed.`
            : action === "no-show"
                ? `Confirm that ${patient} did not attend appointment #${confirmation?.appointment.id}.`
                : `Are you sure you want to cancel appointment #${confirmation?.appointment.id} with ${patient}?`;

    const confirmLabel =
        action === "complete"
            ? "Mark completed"
            : action === "no-show"
                ? "Mark no show"
                : "Cancel appointment";

    return (
        <section className="rounded-2xl border border-line bg-surface p-6">

            {/* Header */}
            <div className="flex flex-wrap items-center justify-between gap-3">
                <h2 className="text-xl font-bold text-heading">
                    Appointment schedule
                </h2>

                {notificationMode && (
                    <button
                        type="button"
                        onClick={() => changeTab("All")}
                        className="text-sm font-semibold text-brand hover:underline"
                    >
                        ← View all appointments
                    </button>
                )}
            </div>

            {/* Appointment Filters */}
            <div className="my-5 flex flex-wrap gap-2">
                {tabs.map(t => (
                    <button
                        key={t}
                        type="button"
                        aria-pressed={activeTab === t}
                        onClick={() => changeTab(t)}
                        className={`rounded-full px-4 py-2 text-sm font-semibold ${
                            activeTab === t
                                ? "bg-brand text-white"
                                : "bg-page text-heading"
                        }`}
                    >
                        {t}{" "}
                        {items.filter(a => matches(a, t, now)).length}
                    </button>
                ))}
            </div>

            {/* Success Message */}
            {message && (
                <p
                    role="status"
                    className="mb-4 rounded-lg bg-green-50 p-3 text-sm text-green-800"
                >
                    {message}
                </p>
            )}

            {/* Error Message */}
            {error && (
                <p
                    role="alert"
                    className="mb-4 rounded-lg bg-red-50 p-3 text-sm text-red-700"
                >
                    {error}
                </p>
            )}

            {/* Empty State */}
            {!filtered.length && (
                <p className="py-5 text-sm text-muted">
                    {notificationMode
                        ? "This appointment is unavailable."
                        : "No appointments in this section."}
                </p>
            )}

            {/* Appointment Cards */}
            <div className="space-y-4">
                {filtered.map(a => {
                    const booked = a.status === "BOOKED";
                    const started = a.startAt <= now;

                    const color =
                        a.status === "CANCELLED"
                            ? "bg-red-50 text-red-700"
                            : a.status === "COMPLETED"
                                ? "bg-green-50 text-green-700"
                                : a.status === "NO_SHOW"
                                    ? "bg-amber-50 text-amber-800"
                                    : "bg-hero text-teal-700";

                    return (
                        <article
                            key={a.id}
                            className="rounded-xl border border-line bg-page p-5"
                        >
                            <div className="flex flex-wrap items-start justify-between gap-4">

                                {/* Patient */}
                                <div>
                                    <h3 className="font-bold text-heading">
                                        {a.patientName || `Patient #${a.patientId}`}
                                    </h3>
                                    <p className="mt-1 text-xs text-muted">
                                        Booking #{a.id} · Patient ID: {a.patientId}
                                    </p>
                                </div>

                                {/* Appointment Date and Time */}
                                <div>
                                    <p className="font-semibold text-heading">
                                        {dateLabel(a.date)}
                                    </p>
                                    <p className="mt-1 text-sm text-muted">
                                        {timeLabel(a.startTime)}
                                        {" – "}
                                        {timeLabel(a.endTime)}
                                    </p>
                                </div>

                                {/* Status */}
                                <span className={`rounded-full px-3 py-1 text-xs font-semibold ${color}`}>
                                    {a.status.replace("_", " ")}
                                </span>
                            </div>

                            {/* Appointment Details */}
                            <details
                                key={`${a.id}-${notificationMode}`}
                                open={notificationMode ? true : undefined}
                                className="mt-4 border-t border-line pt-3 text-sm text-heading"
                            >
                                <summary className="cursor-pointer font-semibold">
                                    View details
                                </summary>

                                <p className="mt-3 whitespace-pre-wrap break-words">
                                    <strong>Reason:</strong>{" "}
                                    {a.reason || "Not provided"}
                                </p>

                                <p className="mt-2">
                                    <strong>Consultation fee:</strong>{" "}
                                    ৳{Number(a.consultationFee).toLocaleString("en-US")}
                                </p>
                            </details>

                            {/* Appointment Actions */}
                            {booked && (
                                <>
                                    <div className="mt-4 flex flex-wrap gap-2">
                                        <button
                                            type="button"
                                            className="btn-primary"
                                            disabled={disabled || !started}
                                            onClick={() => requestUpdate(a, "complete")}
                                        >
                                            Mark completed
                                        </button>

                                        <button
                                            type="button"
                                            className="btn-secondary"
                                            disabled={disabled || !started}
                                            onClick={() => requestUpdate(a, "no-show")}
                                        >
                                            Mark no show
                                        </button>

                                        <button
                                            type="button"
                                            className="min-h-11 rounded-lg border border-red-300 px-4 text-sm font-semibold text-red-700 disabled:opacity-50"
                                            disabled={disabled}
                                            onClick={() => requestUpdate(a, "cancel")}
                                        >
                                            Cancel appointment
                                        </button>
                                    </div>

                                    {!started && (
                                        <p className="mt-3 text-xs text-muted">
                                            Complete and No show become available when the appointment starts.
                                        </p>
                                    )}

                                    {busyId === a.id && (
                                        <p role="status" className="mt-3 text-sm text-muted">
                                            Updating appointment...
                                        </p>
                                    )}
                                </>
                            )}
                        </article>
                    );
                })}
            </div>

            {/* Confirmation Dialog */}
            <ConfirmDialog
                open={confirmation !== null}
                title={dialogTitle}
                description={dialogDescription}
                confirmLabel={confirmLabel}
                cancelLabel={
                    action === "cancel"
                        ? "Keep appointment"
                        : "Go back"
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