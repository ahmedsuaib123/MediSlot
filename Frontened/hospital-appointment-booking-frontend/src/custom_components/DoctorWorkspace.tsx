import axios from "axios";
import Link from "next/link";
import { Suspense } from "react";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { connection } from "next/server";
import SlotManager from "@/custom_components/SlotManager";
import DoctorAppointments from "@/custom_components/DoctorAppointments";
import DashboardCharts from "@/custom_components/DashboardCharts";
import WorkspaceSidebar from "@/custom_components/WorkspaceSidebar";
import { getDoctorWorkspace } from "@/services/doctor-workspace";
import type {
    DoctorView,
    DoctorAppointment,
    DoctorWorkspaceData
} from "@/types/doctor-workspace";

type Props = {
    view: DoctorView;
};

const links = [
    {
        label: "Dashboard",
        href: "/doctor/dashboard",
        view: "dashboard"
    },
    {
        label: "My Appointments",
        href: "/doctor/appointments",
        view: "appointments"
    },
    {
        label: "Availability",
        href: "/doctor/availability",
        view: "availability"
    }
];

// Get Current Request Time
async function getRequestTime() {
    await connection();
    return Date.now();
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

// Appointment Table
function AppointmentTable({
    items
}: {
    items: DoctorAppointment[];
}) {
    if (!items.length) {
        return (
            <p className="py-6 text-sm text-muted">
                No appointments in this section.
            </p>
        );
    }

    return (
        <div className="mt-4 overflow-x-auto">
            <table className="w-full min-w-[510px] text-left text-sm">
                <thead className="border-y border-line text-xs text-muted">
                    <tr>
                        <th className="py-3 pr-4">PATIENT</th>
                        <th className="py-3 pr-4">DATE & TIME</th>
                        <th className="py-3">STATUS</th>
                    </tr>
                </thead>

                <tbody>
                    {items.map(a => (
                        <tr
                            key={a.id}
                            className="border-b border-line last:border-0"
                        >
                            <td className="py-4 pr-4">
                                <p className="font-semibold text-heading">
                                    {a.patientName || `Patient #${a.patientId}`}
                                </p>
                                <p className="mt-1 text-xs text-muted">
                                    Booking #{a.id}
                                </p>
                            </td>

                            <td className="py-4 pr-4">
                                <p className="font-medium text-heading">
                                    {dateLabel(a.date)}
                                </p>
                                <p className="mt-1 text-xs text-muted">
                                    {timeLabel(a.startTime)}
                                    {" – "}
                                    {timeLabel(a.endTime)}
                                </p>
                            </td>

                            <td>
                                <span className={`inline-block whitespace-nowrap rounded-full px-3 py-1 text-xs font-semibold ${
                                    a.status === "CANCELLED"
                                        ? "bg-red-50 text-red-700"
                                        : a.status === "COMPLETED"
                                            ? "bg-green-50 text-green-700"
                                            : a.status === "NO_SHOW"
                                                ? "bg-amber-50 text-amber-800"
                                                : "bg-hero text-teal-700"
                                }`}>
                                    {a.status.replace("_", " ")}
                                </span>
                            </td>
                        </tr>
                    ))}
                </tbody>
            </table>
        </div>
    );
}

// Doctor Workspace Content
async function DoctorContent({ view }: Props) {
    const token = (await cookies()).get("medislot_session")?.value;

    if (!token) {
        redirect("/login");
    }

    let data: DoctorWorkspaceData | null;

    // Load Doctor Workspace
    try {
        data = await getDoctorWorkspace(token);
    } catch (error) {
        if (
            axios.isAxiosError(error) &&
            error.response?.status === 401
        ) {
            redirect("/login");
        }

        return (
            <main className="mx-auto max-w-3xl p-6">
                <section
                    role="alert"
                    className="rounded-2xl border border-line bg-surface p-8"
                >
                    <h1 className="text-xl font-bold text-heading">
                        Unable to load doctor workspace
                    </h1>
                    <p className="mt-3 text-sm text-muted">
                        Please check the backend connection and try again.
                    </p>
                    <form
                        action={links.find(link => link.view === view)?.href}
                        method="get"
                    >
                        <button type="submit" className="btn-primary mt-5">
                            Try again
                        </button>
                    </form>
                </section>
            </main>
        );
    }

    if (!data) redirect("/account");

    const now = await getRequestTime();

    // Bangladesh Date
    const today = new Date(
        now + 6 * 60 * 60 * 1000
    ).toISOString().slice(0, 10);

    const weekEnd = new Date(`${today}T00:00:00Z`);

    weekEnd.setUTCDate(
        weekEnd.getUTCDate() + (7 - weekEnd.getUTCDay()) % 7
    );

    const sunday = weekEnd.toISOString().slice(0, 10);

    // Appointment Statistics
    const active = data.appointments.filter(
        a => a.status !== "CANCELLED"
    );

    const todayAppointments = active.filter(
        a => a.date === today
    );

    const upcomingThisWeek = active.filter(
        a =>
            a.status === "BOOKED" &&
            a.startAt > now &&
            a.date <= sunday
    );

    const patients = new Set(
        active.map(a => a.patientId)
    ).size;

    const monthlyFees = active.filter(
        a =>
            a.status === "COMPLETED" &&
            a.date.slice(0, 7) === today.slice(0, 7)
    ).reduce(
        (sum, a) => sum + Number(a.consultationFee),
        0
    );

    // Available Appointment Slots
    const available = data.slots.filter(
        s => s.status === "AVAILABLE" && s.startAt > now
    );

    const weeklySlots = available.filter(
        s => s.date <= sunday
    ).length;

    const nextSlot = available[0];

    const stats = [
        {
            label: "Appointments today",
            value: todayAppointments.length
        },
        {
            label: "Upcoming this week",
            value: upcomingThisWeek.length
        },
        {
            label: "Unique patients",
            value: patients
        },
        {
            label: "Completed fees this month",
            value: `৳${monthlyFees.toLocaleString("en-US", {
                maximumFractionDigits: 2
            })}`
        }
    ];

    return (
        <main className="mx-auto max-w-[1440px] px-5 pb-12 sm:px-8 lg:px-[60px]">
            <div className="grid items-start gap-6 lg:grid-cols-[220px_minmax(0,1fr)]">

                {/* Doctor Sidebar */}
                <WorkspaceSidebar role="DOCTOR" view={view} />

                {/* Main Content */}
                <div className="min-w-0 space-y-6">

                    {/* Page Header */}
                    <header className="flex flex-wrap items-center justify-between gap-4">
                        <div>
                            <h1 className="text-3xl font-bold text-heading">
                                {view === "dashboard"
                                    ? `Welcome back, ${data.name}`
                                    : view === "appointments"
                                        ? "My appointments"
                                        : "Availability"}
                            </h1>
                            <p className="mt-2 text-sm text-muted">
                                {view === "dashboard"
                                    ? `${data.specialization} · ${dateLabel(today)}`
                                    : "All dates and times are for Bangladesh."}
                            </p>
                        </div>

                        {view !== "availability" && (
                            <Link
                                href={view === "dashboard"
                                    ? "/doctor/availability#create-slot"
                                    : "/doctor/availability"}
                                className="btn-primary"
                                prefetch={false}
                            >
                                {view === "dashboard"
                                    ? "+ Create slot"
                                    : "View availability"}
                            </Link>
                        )}
                    </header>

                    {/* Dashboard View */}
                    {view === "dashboard" ? (
                        <>
                            {/* Statistics Cards */}
                            <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
                                {stats.map(stat => (
                                    <section
                                        key={stat.label}
                                        className="rounded-2xl border border-line bg-surface p-5"
                                    >
                                        <p className="text-sm text-muted">
                                            {stat.label}
                                        </p>
                                        <p className="mt-3 text-2xl font-bold text-heading">
                                            {stat.value}
                                        </p>
                                    </section>
                                ))}
                            </div>

                            {/* Dashboard Charts */}
                            <DashboardCharts role="DOCTOR" />

                            <div className="grid items-start gap-6 xl:grid-cols-[minmax(0,1.7fr)_minmax(0,1fr)]">

                                {/* Today's Appointments */}
                                <section className="rounded-2xl border border-line bg-surface p-6">
                                    <div className="flex flex-wrap items-center justify-between gap-3">
                                        <h2 className="text-xl font-bold text-heading">
                                            Today’s appointments
                                        </h2>
                                        <Link
                                            href="/doctor/appointments"
                                            className="text-sm font-semibold text-brand"
                                        >
                                            View all appointments
                                        </Link>
                                    </div>

                                    <AppointmentTable items={todayAppointments} />
                                </section>

                                {/* Right Column */}
                                <div className="space-y-6">

                                    {/* Availability Status */}
                                    <section className="rounded-2xl border border-line bg-surface p-6">
                                        <h2 className="text-xl font-bold text-heading">
                                            Availability status
                                        </h2>

                                        <span className="mt-4 inline-block rounded-full bg-hero px-3 py-1 text-xs font-semibold text-teal-700">
                                            {available.length
                                                ? "Slots available"
                                                : "No upcoming slots"}
                                        </span>

                                        <p className="mt-5 text-sm text-muted">
                                            Next available slot
                                        </p>

                                        <p className="mt-2 font-bold text-heading">
                                            {nextSlot
                                                ? `${dateLabel(nextSlot.date)}, ${timeLabel(nextSlot.startTime)}`
                                                : "None available"}
                                        </p>

                                        <div className="mt-5 border-t border-line pt-5">
                                            <p className="text-sm text-muted">
                                                This week
                                            </p>
                                            <p className="mt-2 font-bold text-heading">
                                                {weeklySlots} available slots
                                            </p>
                                        </div>
                                    </section>

                                    {/* Quick Actions */}
                                    <section className="rounded-2xl border border-line bg-surface p-6">
                                        <h2 className="text-lg font-bold text-heading">
                                            Quick actions
                                        </h2>
                                        <div className="mt-4 flex flex-wrap gap-3">
                                            <Link
                                                href="/doctor/appointments"
                                                className="btn-primary"
                                            >
                                                Manage appointments
                                            </Link>
                                        </div>
                                    </section>
                                </div>
                            </div>
                        </>
                    ) : view === "appointments" ? (
                        <DoctorAppointments
                            items={data.appointments}
                            initialNow={now}
                        />
                    ) : (
                        <div id="create-slot" className="scroll-mt-28">
                            <SlotManager
                                slots={data.slots}
                                usedSlotIds={data.appointments.map(a => a.slotId)}
                                today={today}
                            />
                        </div>
                    )}
                </div>
            </div>
        </main>
    );
}

// Doctor Workspace
export default function DoctorWorkspace({ view }: Props) {
    return (
        <Suspense fallback={
            <p className="p-10 text-center text-muted">
                Loading doctor workspace...
            </p>
        }>
            <DoctorContent view={view} />
        </Suspense>
    );
}