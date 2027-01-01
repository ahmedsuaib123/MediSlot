import axios, { type AxiosInstance } from "axios";
import Link from "next/link";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import AdminUsers, { type AdminUser } from "@/custom_components/AdminUsers";
import AdminDoctors, { type AdminDoctor } from "@/custom_components/AdminDoctors";
import AdminPatients, { type AdminPatient } from "@/custom_components/AdminPatients";
import AdminAppointments, { type AdminAppointment } from "@/custom_components/AdminAppointments";
import DashboardCharts from "@/custom_components/DashboardCharts";
import WorkspaceSidebar from "@/custom_components/WorkspaceSidebar";
import type { Account, AuthMeResponse, Role } from "@/types/auth";
import type { Appointment } from "@/types/appointment";

export type AdminView =
    | "dashboard"
    | "users"
    | "doctors"
    | "patients"
    | "appointments";

type Query = {
    page?: string;
    status?: string;
    q?: string;
    role?: string;
    from?: string;
    to?: string;
};

type UserResult = {
    data: AdminUser[];
    meta: { total: number; totalPages: number };
};

type DoctorResult = {
    data: AdminDoctor[];
    meta: { total: number; totalPages: number };
};

type PatientResult = {
    data: AdminPatient[];
    meta: { total: number; totalPages: number };
};

type AppointmentResult = {
    items: Appointment[];
    total: number;
};

type AdminAppointmentResult = {
    items: AdminAppointment[];
    total: number;
    totalPages: number;
};

const statuses = ["BOOKED", "COMPLETED", "CANCELLED", "NO_SHOW"];

const links: { view: AdminView; label: string }[] = [
    { view: "dashboard", label: "Dashboard" },
    { view: "users", label: "Users" },
    { view: "doctors", label: "Doctors" },
    { view: "patients", label: "Patients" },
    { view: "appointments", label: "Appointments" }
];

const money = (value: string) =>
    "৳" + Number(value).toLocaleString("en-US");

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

// Status Badge
function Badge({ value }: { value: string }) {
    const color = ["CANCELLED", "Inactive"].includes(value)
        ? "bg-red-50 text-red-700"
        : ["COMPLETED", "Active"].includes(value)
            ? "bg-emerald-50 text-emerald-700"
            : value === "NO_SHOW"
                ? "bg-amber-50 text-amber-800"
                : "bg-hero text-teal-700";

    return (
        <span className={`whitespace-nowrap rounded-full px-3 py-1 text-xs font-semibold ${color}`}>
            {value.replace("_", " ")}
        </span>
    );
}

// Recent Appointment Table
function AppointmentsTable({ items }: { items: AdminAppointment[] }) {
    if (!items.length) {
        return (
            <p className="py-6 text-sm text-muted">
                No appointments found.
            </p>
        );
    }

    return (
        <div className="overflow-x-auto">
            <table className="w-full min-w-[850px] text-left text-sm">
                <thead className="border-y border-line text-xs text-muted">
                    <tr>
                        <th className="py-3 pr-4">BOOKING</th>
                        <th className="pr-4">PATIENT</th>
                        <th className="pr-4">DOCTOR</th>
                        <th className="pr-4">DATE & TIME</th>
                        <th className="pr-4">FEE</th>
                        <th>STATUS</th>
                    </tr>
                </thead>
                <tbody>
                    {items.map(a => (
                        <tr key={a.id} className="border-b border-line last:border-0">
                            <td className="py-4 pr-4 font-semibold text-heading">
                                #{a.id}
                            </td>
                            <td className="py-4 pr-4">
                                <p className="font-semibold text-heading break-words">
                                    {a.patientName || `Patient #${a.patientId}`}
                                </p>
                                {a.patientName && (
                                    <p className="mt-1 text-xs text-muted">
                                        ID: #{a.patientId}
                                    </p>
                                )}
                            </td>
                            <td className="py-4 pr-4">
                                <p className="font-semibold text-heading break-words">
                                    {a.doctorName || "Doctor unavailable"}
                                </p>
                            </td>
                            <td className="whitespace-nowrap py-4 pr-4">
                                <p className="font-semibold text-heading">
                                    {dateLabel(a.slotDate)}
                                </p>
                                <p className="mt-1 text-xs text-muted">
                                    {timeLabel(a.startTime)}
                                    {" – "}
                                    {timeLabel(a.endTime)}
                                </p>
                            </td>
                            <td className="whitespace-nowrap py-4 pr-4 text-heading">
                                {money(a.consultationFee)}
                            </td>
                            <td className="py-4">
                                <Badge value={a.status} />
                            </td>
                        </tr>
                    ))}
                </tbody>
            </table>
        </div>
    );
}

// Date Validation
function validDate(value: string) {
    if (!value) return true;
    if (!/^\d{4}-\d{2}-\d{2}$/.test(value) || value.startsWith("0000-")) {
        return false;
    }

    const date = new Date(value + "T00:00:00Z");
    return !Number.isNaN(date.getTime()) &&
        date.toISOString().slice(0, 10) === value;
}

// Load Admin Workspace Data
async function loadAdminData(
    api: AxiosInstance,
    view: AdminView,
    query: Query,
    page: number,
    status: string,
    limit: number
) {
    try {
        // Dashboard
        if (view === "dashboard") {
            const [
                users, doctors, patients, appointments,
                booked, completed, cancelled, noShow
            ] = await Promise.all([
                api.get<UserResult>("/users", {
                    params: { limit: 1 }
                }),
                api.get<UserResult>("/users", {
                    params: { limit: 1, role: "DOCTOR" }
                }),
                api.get<UserResult>("/users", {
                    params: { limit: 1, role: "PATIENT" }
                }),
                api.get<AdminAppointmentResult>("/admin/appointments", {
                    params: { limit: 5 }
                }),
                api.get<AppointmentResult>("/appointments", {
                    params: { limit: 1, status: "BOOKED" }
                }),
                api.get<AppointmentResult>("/appointments", {
                    params: { limit: 1, status: "COMPLETED" }
                }),
                api.get<AppointmentResult>("/appointments", {
                    params: { limit: 1, status: "CANCELLED" }
                }),
                api.get<AppointmentResult>("/appointments", {
                    params: { limit: 1, status: "NO_SHOW" }
                })
            ]);

            const stats = [
                {
                    label: "Total users",
                    value: users.data.meta.total,
                    href: "/admin/users"
                },
                {
                    label: "Doctor accounts",
                    value: doctors.data.meta.total,
                    href: "/admin/doctors"
                },
                {
                    label: "Patient accounts",
                    value: patients.data.meta.total,
                    href: "/admin/users?role=PATIENT"
                },
                {
                    label: "Total appointments",
                    value: appointments.data.total,
                    href: "/admin/appointments"
                }
            ];

            const summary = [
                { label: "Booked", value: booked.data.total },
                { label: "Completed", value: completed.data.total },
                { label: "Cancelled", value: cancelled.data.total },
                { label: "No show", value: noShow.data.total }
            ];

            return {
                kind: "dashboard" as const,
                stats,
                summary,
                appointments: appointments.data.items
            };
        }

        const q = (query.q || "").trim().slice(0, 100);

        // Appointment Management
        if (view === "appointments") {
            const from = query.from || "";
            const to = query.to || "";

            const filterError =
                !validDate(from) || !validDate(to)
                    ? "Enter valid dates."
                    : from && to && from > to
                        ? "Start date must not be after end date."
                        : undefined;

            const data: AdminAppointmentResult = filterError
                ? { items: [], total: 0, totalPages: 0 }
                : (
                    await api.get<AdminAppointmentResult>("/admin/appointments", {
                        params: {
                            page,
                            limit,
                            status: status || undefined,
                            search: q || undefined,
                            from: from || undefined,
                            to: to || undefined
                        }
                    })
                ).data;

            return {
                kind: "appointments" as const,
                data,
                q,
                status,
                from,
                to,
                filterError
            };
        }

        // Doctor Management
        if (view === "doctors") {
            const { data } = await api.get<DoctorResult>("/admin/doctors", {
                params: { page, limit, search: q || undefined }
            });

            return { kind: "doctors" as const, data, q };
        }

        // Patient Management
        if (view === "patients") {
            const { data } = await api.get<PatientResult>("/admin/patients", {
                params: { page, limit, search: q || undefined }
            });

            return { kind: "patients" as const, data, q };
        }

        // User Management
        const role: Role | "" =
            ["ADMIN", "DOCTOR", "PATIENT"].includes(query.role || "")
                ? query.role as Role
                : "";

        const { data } = await api.get<UserResult>("/users", {
            params: {
                page,
                limit,
                role: role || undefined,
                search: q || undefined
            }
        });

        return { kind: "users" as const, data, role, q };
    } catch {
        return null;
    }
}

// Admin Workspace
export default async function AdminWorkspace({
    view,
    query
}: {
    view: AdminView;
    query: Query;
}) {
    const token = (await cookies()).get("medislot_session")?.value;
    if (!token) redirect("/login");

    const api = axios.create({
        baseURL: process.env.API_URL || "http://localhost:3000",
        headers: { Authorization: `Bearer ${token}` },
        timeout: 15000,
        maxRedirects: 0
    });

    const pageNumber = Number(query.page || "1");
    const page =
        Number.isSafeInteger(pageNumber) &&
        pageNumber > 0 &&
        pageNumber <= 100000
            ? pageNumber
            : 1;

    const status =
        view === "appointments" && statuses.includes(query.status || "")
            ? query.status!
            : "";

    const limit = 10;
    let account: Account;

    // Authentication Validation
    try {
        const me = await api.get<AuthMeResponse>("/auth/me");
        account = me.data.account;
    } catch (error) {
        if (
            axios.isAxiosError(error) &&
            [401, 403].includes(error.response?.status || 0)
        ) {
            redirect("/login");
        }

        return (
            <main className="mx-auto max-w-3xl p-6 text-heading" role="alert">
                Unable to verify your session. Please refresh.
            </main>
        );
    }

    // Role Validation
    if (account.role !== "ADMIN") {
        redirect(
            account.role === "DOCTOR"
                ? "/doctor/dashboard"
                : "/patient/dashboard"
        );
    }

    const result = await loadAdminData(api, view, query, page, status, limit);
    let content: React.ReactNode;

    // Data Loading Error
    if (!result) {
        content = (
            <section role="alert" className="rounded-2xl border border-line bg-surface p-6">
                <h2 className="font-semibold text-heading">
                    Unable to load admin data
                </h2>
                <p className="mt-2 text-sm text-muted">
                    Check your backend connection and permissions.
                </p>
                <a href={`/admin/${view}`} className="btn-secondary mt-4">
                    Try again
                </a>
            </section>
        );
    }

    // Dashboard
    else if (result.kind === "dashboard") {
        content = (
            <>
                <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
                    {result.stats.map(stat => (
                        <Link
                            href={stat.href}
                            key={stat.label}
                            className="rounded-2xl border border-line bg-surface p-5 hover:shadow-sm"
                        >
                            <p className="text-sm text-muted">
                                {stat.label}
                            </p>
                            <p className="mt-3 text-3xl font-bold text-heading">
                                {stat.value}
                            </p>
                        </Link>
                    ))}
                </div>

                <section className="rounded-2xl border border-line bg-surface p-6">
                    <h2 className="text-xl font-bold text-heading">
                        Appointment status
                    </h2>
                    <div className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-4">
                        {result.summary.map(item => (
                            <div
                                key={item.label}
                                className="rounded-xl border border-line bg-page p-4"
                            >
                                <p className="text-xs text-muted">
                                    {item.label}
                                </p>
                                <p className="mt-2 text-xl font-bold text-heading">
                                    {item.value}
                                </p>
                            </div>
                        ))}
                    </div>
                </section>

                <DashboardCharts role="ADMIN" />

                <section className="rounded-2xl border border-line bg-surface p-6">
                    <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
                        <h2 className="text-xl font-bold text-heading">
                            Recent appointments
                        </h2>
                        <Link
                            className="text-sm font-semibold text-brand"
                            href="/admin/appointments"
                        >
                            View all appointments
                        </Link>
                    </div>
                    <AppointmentsTable items={result.appointments} />
                </section>
            </>
        );
    }

    // Appointment Management
    else if (result.kind === "appointments") {
        const { data, q, status, from, to, filterError } = result;

        content = (
            <AdminAppointments
                key={JSON.stringify([q, status, from, to, page])}
                items={data.items}
                q={q}
                status={status}
                from={from}
                to={to}
                page={page}
                total={data.total}
                totalPages={data.totalPages}
                filterError={filterError}
            />
        );
    }

    // Doctor Management
    else if (result.kind === "doctors") {
        const { data, q } = result;

        content = (
            <AdminDoctors
                key={JSON.stringify([q, page])}
                items={data.data}
                q={q}
                page={page}
                total={data.meta.total}
                totalPages={data.meta.totalPages}
            />
        );
    }

    // Patient Management
    else if (result.kind === "patients") {
        const { data, q } = result;

        content = (
            <AdminPatients
                key={JSON.stringify([q, page])}
                items={data.data}
                q={q}
                page={page}
                total={data.meta.total}
                totalPages={data.meta.totalPages}
            />
        );
    }

    // User Management
    else {
        const { data, q, role } = result;

        content = (
            <AdminUsers
                key={JSON.stringify([view, role, q, page])}
                items={data.data}
                view="users"
                role={role}
                q={q}
                page={page}
                total={data.meta.total}
                totalPages={data.meta.totalPages}
                currentUserId={account.userid}
            />
        );
    }

    return (
        <main className="mx-auto max-w-[1440px] px-5 pb-12 sm:px-8 lg:px-[60px]">
            <div className="grid items-start gap-6 lg:grid-cols-[220px_minmax(0,1fr)]">
                <WorkspaceSidebar role="ADMIN" view={view} />

                <div className="min-w-0 space-y-6">
                    <header>
                        <h1 className="text-3xl font-bold text-heading">
                            {view === "dashboard"
                                ? `Welcome, ${account.fullname}`
                                : links.find(link => link.view === view)?.label}
                        </h1>
                        <p className="mt-2 text-sm text-muted">
                            {view === "dashboard"
                                ? "Overview of MediSlot accounts and appointments."
                                : "Review hospital system records."}
                        </p>
                    </header>
                    {content}
                </div>
            </div>
        </main>
    );
}