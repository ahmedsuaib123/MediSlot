"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import DashboardCharts from "@/custom_components/DashboardCharts";
import WorkspaceSidebar from "@/custom_components/WorkspaceSidebar";
import ConfirmDialog from "@/custom_components/ConfirmDialog";
import {
    cancelAppointment,
    getAppointmentById
} from "@/services/appointments";
import { getApiError } from "@/services/auth";
import type { Appointment, PatientAppointment } from "@/types/appointment";

type WorkspaceProps = {
    view: "dashboard" | "appointments";
    name: string;
    appointments: PatientAppointment[];
    now: number;
};

type Filter = "upcoming" | "past" | "cancelled";

type DetailState =
    | { id: number; status: "loading" }
    | { id: number; status: "success"; data: Appointment }
    | { id: number; status: "error"; message: string };

const CANCELLATION_WINDOW_MS = 2 * 60 * 60 * 1000;

// Appointment Start Time
function startAt(a: PatientAppointment) {
    return Date.parse(`${a.slotDate}T${a.startTime}+06:00`);
}

// Validate Cancellation at Action Time
function canCancelAtCurrentTime(a: PatientAppointment) {
    return (
        a.status === "BOOKED" &&
        startAt(a) - Date.now() >= CANCELLATION_WINDOW_MS
    );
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
    const [hours, minutes] = time.split(":");
    const h = Number(hours);
    return `${h % 12 || 12}:${minutes} ${h >= 12 ? "PM" : "AM"}`;
}

// Format Consultation Fee
function feeLabel(fee: string) {
    return `৳${Number(fee).toLocaleString("en-US")}`;
}

// Format Timestamp
function timestampLabel(value: string) {
    return new Intl.DateTimeFormat("en-GB", {
        dateStyle: "medium",
        timeStyle: "short",
        timeZone: "Asia/Dhaka"
    }).format(new Date(value));
}

// Appointment Filter
function getAppointmentFilter(
    appointment: PatientAppointment,
    now: number
): Filter {
    if (appointment.status === "CANCELLED") {
        return "cancelled";
    }

    if (
        appointment.status === "BOOKED" &&
        startAt(appointment) > now
    ) {
        return "upcoming";
    }

    return "past";
}

export default function PatientWorkspace({
    view,
    name,
    appointments,
    now
}: WorkspaceProps) {
    const router = useRouter();
    const searchParams = useSearchParams();

    const [pendingId, setPendingId] = useState<number | null>(null);
    const [changes, setChanges] = useState<Record<number, Appointment>>({});
    const [message, setMessage] = useState("");
    const [error, setError] = useState("");
    const [detail, setDetail] = useState<DetailState | null>(null);
    const [cancelTarget, setCancelTarget] = useState<PatientAppointment | null>(null);

    const busy = useRef(false);
    const detailRequest = useRef<AbortController | null>(null);

    useEffect(() => {
        return () => detailRequest.current?.abort();
    }, []);

    // Updated Appointment List
    const list = appointments.map(a => ({
        ...a,
        ...changes[a.id]
    }));

    // Read Destination From URL
    const requestedFilter = searchParams.get("filter");
    const requestedId = searchParams.get("appointmentId");

    const appointmentId =
        requestedId &&
        /^[1-9]\d*$/.test(requestedId) &&
        Number.isSafeInteger(Number(requestedId))
            ? Number(requestedId)
            : null;

    const target =
        view === "appointments" && appointmentId !== null
            ? list.find(a => a.id === appointmentId)
            : undefined;

    const highlightedId = target?.id;

    // Determine Filter Using Current Appointment Status
    const filter: Filter = target
        ? getAppointmentFilter(target, now)
        : requestedFilter === "past" ||
            requestedFilter === "cancelled"
            ? requestedFilter
            : "upcoming";

    // Scroll to Notification Appointment
    useEffect(() => {
        if (highlightedId === undefined) return;

        document
            .getElementById(`appointment-${highlightedId}`)
            ?.scrollIntoView({ block: "nearest" });
    }, [highlightedId, filter]);

    // Appointment Groups
    const upcoming = list.filter(
        a => a.status === "BOOKED" && startAt(a) > now
    ).sort(
        (a, b) => startAt(a) - startAt(b)
    );

    const cancelled = list.filter(
        a => a.status === "CANCELLED"
    );

    const completed = list.filter(
        a => a.status === "COMPLETED"
    );

    const past = list.filter(
        a => a.status !== "CANCELLED" &&
            !upcoming.some(item => item.id === a.id)
    );

    const groups = { upcoming, past, cancelled };

    const visible =
        view === "dashboard"
            ? upcoming.slice(0, 1)
            : groups[filter];

    // Get Appointment Details
    async function loadDetails(id: number) {
        detailRequest.current?.abort();

        const controller = new AbortController();
        detailRequest.current = controller;

        setDetail({ id, status: "loading" });

        try {
            const appointment = await getAppointmentById(
                id,
                controller.signal
            );

            if (!controller.signal.aborted) {
                setDetail({
                    id,
                    status: "success",
                    data: appointment
                });
            }
        } catch (error) {
            if (!controller.signal.aborted) {
                setDetail({
                    id,
                    status: "error",
                    message: getApiError(error)
                });
            }
        } finally {
            if (detailRequest.current === controller) {
                detailRequest.current = null;
            }
        }
    }

    // Toggle Appointment Details
    function toggleDetails(id: number) {
        if (detail?.id === id) {
            detailRequest.current?.abort();
            setDetail(null);
            return;
        }

        void loadDetails(id);
    }

    // Change Appointment Filter
    function changeFilter(value: Filter) {
        detailRequest.current?.abort();
        setDetail(null);

        router.replace(
            `/patient/appointments?filter=${value}`,
            { scroll: false }
        );
    }

    // Open Cancellation Dialog
    function requestCancellation(a: PatientAppointment) {
        if (busy.current) return;

        setError("");
        setMessage("");

        if (!canCancelAtCurrentTime(a)) {
            setError("Patients can cancel only 2 hours or more before the appointment.");
            return;
        }

        setCancelTarget(a);
    }

    // Confirm Cancellation
    async function handleCancel() {
        if (!cancelTarget || busy.current) return;

        const a = list.find(item => item.id === cancelTarget.id);

        if (!a || !canCancelAtCurrentTime(a)) {
            setCancelTarget(null);
            setError("This appointment is no longer eligible for cancellation.");
            return;
        }

        setError("");
        setMessage("");
        busy.current = true;
        setPendingId(a.id);

        if (detail?.id === a.id) {
            detailRequest.current?.abort();
            setDetail(null);
        }

        try {
            const updated = await cancelAppointment(a.id);

            setChanges(previous => ({
                ...previous,
                [a.id]: updated
            }));

            setMessage("Appointment cancelled successfully.");
            router.refresh();
        } catch (error) {
            setError(getApiError(error));
        } finally {
            busy.current = false;
            setPendingId(null);
            setCancelTarget(null);
        }
    }

    return (
        <main className="mx-auto max-w-[1440px] px-5 pb-12 sm:px-8 lg:px-[60px]">
            <div className="grid items-start gap-6 lg:grid-cols-[220px_minmax(0,1fr)]">
                <WorkspaceSidebar role="PATIENT" view={view} />

                <div className="min-w-0 space-y-6">

                    {/* Page Header */}
                    <header className="flex flex-wrap items-center justify-between gap-4">
                        <div>
                            <h1 className="text-2xl font-bold text-heading sm:text-3xl">
                                {view === "dashboard"
                                    ? `Welcome, ${name}`
                                    : "My appointments"}
                            </h1>
                            <p className="mt-2 text-sm text-muted">
                                {view === "dashboard"
                                    ? "Here's an overview of your upcoming visits."
                                    : "Manage upcoming visits and review your appointment history."}
                            </p>
                        </div>

                        <Link href="/doctors" className="btn-primary">
                            Book appointment
                        </Link>
                    </header>

                    {/* Dashboard Statistics and Filters */}
                    {view === "dashboard" ? (
                        <div className="grid gap-4 sm:grid-cols-3">
                            {[
                                {
                                    label: "Upcoming appointments",
                                    value: upcoming.length
                                },
                                {
                                    label: "Completed visits",
                                    value: completed.length
                                },
                                {
                                    label: "Cancelled appointments",
                                    value: cancelled.length
                                }
                            ].map(item => (
                                <section
                                    key={item.label}
                                    className="rounded-2xl border border-line bg-surface p-5"
                                >
                                    <p className="text-sm text-muted">
                                        {item.label}
                                    </p>
                                    <p className="mt-3 text-3xl font-bold text-heading">
                                        {item.value}
                                    </p>
                                </section>
                            ))}
                        </div>
                    ) : (
                        <div className="flex flex-wrap gap-2">
                            {(["upcoming", "past", "cancelled"] as Filter[]).map(item => (
                                <button
                                    key={item}
                                    type="button"
                                    aria-pressed={filter === item}
                                    onClick={() => changeFilter(item)}
                                    className={`rounded-full px-4 py-2 text-sm font-semibold capitalize ${
                                        filter === item
                                            ? "bg-brand text-white"
                                            : "bg-surface text-heading"
                                    }`}
                                >
                                    {item} {groups[item].length}
                                </button>
                            ))}
                        </div>
                    )}

                    {/* Dashboard Charts */}
                    {view === "dashboard" && (
                        <DashboardCharts role="PATIENT" />
                    )}

                    {/* Success Message */}
                    {message && (
                        <p role="status" className="rounded-lg bg-green-50 p-4 text-sm text-green-800">
                            {message}
                        </p>
                    )}

                    {/* Error Message */}
                    {error && (
                        <p role="alert" className="rounded-lg bg-red-50 p-4 text-sm text-red-700">
                            {error}
                        </p>
                    )}

                    {/* Appointment Cards */}
                    <div className="space-y-4">
                        <h2 className="text-xl font-bold text-heading">
                            {view === "dashboard"
                                ? "Next appointment"
                                : "Appointments"}
                        </h2>

                        {visible.length === 0 ? (
                            <section className="rounded-2xl border border-line bg-surface p-6">
                                <p className="text-muted">
                                    No appointments in this section.
                                </p>
                                <Link href="/doctors" className="btn-secondary mt-4">
                                    Find Doctors
                                </Link>
                            </section>
                        ) : visible.map(a => (
                            <article
                                key={a.id}
                                id={`appointment-${a.id}`}
                                className={`scroll-mt-24 rounded-2xl border bg-surface p-5 sm:p-6 ${
                                    highlightedId === a.id
                                        ? "border-brand ring-1 ring-brand"
                                        : "border-line"
                                }`}
                            >
                                <div className="flex flex-wrap items-start justify-between gap-5">

                                    {/* Doctor Information */}
                                    <div>
                                        <h3 className="font-bold text-heading">
                                            {a.doctorName}
                                        </h3>
                                        <p className="mt-1 text-sm text-muted">
                                            {a.specialization}
                                        </p>
                                        <span className={`mt-3 inline-block rounded-full px-3 py-1 text-xs font-semibold ${
                                            a.status === "CANCELLED"
                                                ? "bg-red-50 text-red-700"
                                                : "bg-hero text-heading"
                                        }`}>
                                            {a.status}
                                        </span>
                                    </div>

                                    {/* Date and Time */}
                                    <div>
                                        <p className="text-xs text-muted">
                                            DATE & TIME
                                        </p>
                                        <p className="mt-2 font-semibold text-heading">
                                            {dateLabel(a.slotDate)}
                                        </p>
                                        <p className="mt-1 text-sm text-muted">
                                            {timeLabel(a.startTime)}
                                            {" – "}
                                            {timeLabel(a.endTime)}
                                        </p>
                                    </div>

                                    {/* Consultation Fee */}
                                    <div>
                                        <p className="text-xs text-muted">FEE</p>
                                        <p className="mt-2 font-bold text-heading">
                                            {feeLabel(a.consultationFee)}
                                        </p>
                                    </div>
                                </div>

                                {/* Appointment Details */}
                                {detail?.id === a.id && (
                                    <div
                                        id={`appointment-detail-${a.id}`}
                                        aria-busy={detail.status === "loading"}
                                        className="mt-4 space-y-2 rounded-lg bg-hero p-4 text-sm"
                                    >
                                        {detail.status === "loading" && (
                                            <p role="status" className="text-muted">
                                                Loading appointment details...
                                            </p>
                                        )}

                                        {detail.status === "error" && (
                                            <>
                                                <p role="alert" className="text-red-500">
                                                    {detail.message}
                                                </p>
                                                <button
                                                    type="button"
                                                    onClick={() => void loadDetails(a.id)}
                                                    className="btn-secondary mt-2"
                                                >
                                                    Try Again
                                                </button>
                                            </>
                                        )}

                                        {detail.status === "success" && (
                                            <>
                                                <p>
                                                    <strong>Booking ID:</strong> #{detail.data.id}
                                                </p>
                                                <p className="break-words">
                                                    <strong>Reason:</strong> {detail.data.reason}
                                                </p>
                                                <p>
                                                    <strong>Booked at:</strong>{" "}
                                                    {timestampLabel(detail.data.bookedAt)}
                                                </p>
                                                <p>
                                                    <strong>Status:</strong> {detail.data.status}
                                                </p>

                                                {detail.data.cancelledAt && (
                                                    <p>
                                                        <strong>Cancelled at:</strong>{" "}
                                                        {timestampLabel(detail.data.cancelledAt)}
                                                    </p>
                                                )}
                                            </>
                                        )}
                                    </div>
                                )}

                                {/* Action Buttons */}
                                <div className="mt-5 flex flex-wrap gap-3">
                                    <button
                                        type="button"
                                        className="btn-secondary"
                                        disabled={pendingId === a.id}
                                        aria-expanded={detail?.id === a.id}
                                        aria-controls={detail?.id === a.id
                                            ? `appointment-detail-${a.id}`
                                            : undefined}
                                        onClick={() => toggleDetails(a.id)}
                                    >
                                        {detail?.id === a.id
                                            ? "Hide details"
                                            : "View details"}
                                    </button>

                                    {a.status === "BOOKED" && (
                                        <button
                                            type="button"
                                            disabled={
                                                pendingId !== null ||
                                                startAt(a) - now < CANCELLATION_WINDOW_MS
                                            }
                                            onClick={() => requestCancellation(a)}
                                            className="min-h-11 rounded-[10px] border border-red-300 px-5 py-2 text-sm font-semibold text-red-700"
                                        >
                                            {pendingId === a.id
                                                ? "Cancelling..."
                                                : "Cancel"}
                                        </button>
                                    )}
                                </div>

                                {a.status === "BOOKED" &&
                                    startAt(a) - now < CANCELLATION_WINDOW_MS && (
                                        <p className="mt-3 text-xs text-muted">
                                            Cancellation closes 2 hours before the appointment.
                                        </p>
                                    )}
                            </article>
                        ))}
                    </div>

                    {/* Dashboard Quick Actions */}
                    {view === "dashboard" && (
                        <section className="rounded-2xl border border-line bg-surface p-6">
                            <h2 className="text-lg font-bold text-heading">
                                Quick actions
                            </h2>
                            <div className="mt-4 flex flex-wrap gap-3">
                                <Link href="/doctors" className="btn-primary">
                                    Find a doctor
                                </Link>
                                <Link
                                    href="/patient/appointments"
                                    prefetch={false}
                                    className="btn-secondary"
                                >
                                    View all appointments
                                </Link>
                            </div>
                        </section>
                    )}
                </div>
            </div>

            {/* Cancellation Confirmation */}
            <ConfirmDialog
                open={cancelTarget !== null}
                title="Cancel appointment?"
                description={
                    cancelTarget
                        ? `Are you sure you want to cancel appointment #${cancelTarget.id} with ${cancelTarget.doctorName}?`
                        : ""
                }
                confirmLabel="Cancel appointment"
                cancelLabel="Keep appointment"
                loadingLabel="Cancelling..."
                loading={pendingId !== null}
                onConfirm={() => void handleCancel()}
                onClose={() => {
                    if (!busy.current) setCancelTarget(null);
                }}
            />
        </main>
    );
}