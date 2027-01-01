import { Suspense } from "react";
import Link from "next/link";
import { redirect } from "next/navigation";
import { connection } from "next/server";
import WorkspaceSidebar from "@/custom_components/WorkspaceSidebar";
import FormInput from "@/custom_components/FormInput";
import { backend, getSession } from "@/services/session";
import { getApiError } from "@/services/auth";
import { availabilityDateSchema } from "@/validations/availability.schema";
import {
    adminAvailabilityResponseSchema,
    type AdminAvailabilityResponse,
    type AdminAvailabilityDoctor,
    type AdminAvailabilitySlot
} from "@/validations/admin-availability.schema";

type Props = {
    searchParams: Promise<Record<string, string | string[] | undefined>>;
};

const base = "/admin/availability";
const pageSize = 10;

// Get Current Request Time
async function getRequestTime() {
    await connection();
    return Date.now();
}

// Get Bangladesh Date
function getToday(now: number) {
    return new Date(now + 6 * 60 * 60 * 1000)
        .toISOString()
        .slice(0, 10);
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

// Check If Slot Is Currently Available
function isAvailable(
    doctor: AdminAvailabilityDoctor,
    slot: AdminAvailabilitySlot,
    date: string,
    now: number
) {
    const time = slot.start_time.length === 5
        ? `${slot.start_time}:00`
        : slot.start_time;

    return doctor.isActive &&
        doctor.isEmailVerified &&
        slot.status === "AVAILABLE" &&
        Date.parse(`${date}T${time}+06:00`) > now;
}

// Summary Card
function SummaryCard({
    label,
    value
}: {
    label: string;
    value: number;
}) {
    return (
        <div className="rounded-2xl border border-line bg-surface p-5">
            <p className="text-sm text-muted">{label}</p>
            <p className="mt-2 text-3xl font-bold text-heading">
                {value}
            </p>
        </div>
    );
}

// Admin Availability Content
async function AdminAvailabilityContent({ searchParams }: Props) {
    // Authentication
    const session = await getSession();

    if (!session) redirect("/login");

    if (session.account.role !== "ADMIN") {
        redirect(
            session.account.role === "DOCTOR"
                ? "/doctor/dashboard"
                : "/patient/dashboard"
        );
    }

    const query = await searchParams;
    const now = await getRequestTime();

    const single = (key: string) =>
        typeof query[key] === "string" ? query[key] : undefined;

    const date = single("date") ?? getToday(now);
    const q = (single("q") ?? "").trim().slice(0, 100);
    const inputFilter = single("filter") ?? "all";

    const filter = [
        "all",
        "scheduled",
        "unscheduled",
        "inactive"
    ].includes(inputFilter)
        ? inputFilter
        : "all";

    const requestedPage = Number(single("page") ?? 1);

    // Restore Expanded Doctor Schedule
    const requestedDoctorId = Number(single("doctorId") ?? 0);

    const expandedDoctorId =
        Number.isSafeInteger(requestedDoctorId) &&
        requestedDoctorId > 0
            ? requestedDoctorId
            : null;

    let data: AdminAvailabilityResponse | null = null;
    let error = "";

    // Validate Requested Date
    const validation = availabilityDateSchema.safeParse(date);

    if (!validation.success) {
        error = "Select a valid date.";
    } else {
        try {
            const response = await backend.get("/admin/availability", {
                params: { date },
                headers: {
                    Authorization: `Bearer ${session.token}`
                }
            });

            const result = adminAvailabilityResponseSchema.safeParse(
                response.data
            );

            if (!result.success || result.data.slotDate !== date) {
                error = "Invalid availability response.";
            } else {
                data = result.data;
            }
        } catch (errorValue) {
            error = getApiError(errorValue);
        }
    }

    const doctors = data?.doctors ?? [];

    // Filter Doctors
    const filtered = doctors.filter(doctor => {
        const search = q.toLowerCase();

        const matchesSearch =
            doctor.fullname.toLowerCase().includes(search) ||
            doctor.specialization.toLowerCase().includes(search);

        if (!matchesSearch) return false;

        if (filter === "scheduled") {
            return doctor.slots.length > 0;
        }

        if (filter === "unscheduled") {
            return doctor.slots.length === 0;
        }

        if (filter === "inactive") {
            return !doctor.isActive || !doctor.isEmailVerified;
        }

        return true;
    });

    const totalPages = Math.ceil(filtered.length / pageSize);

    const page =
        Number.isSafeInteger(requestedPage) &&
        requestedPage > 0
            ? Math.min(requestedPage, Math.max(totalPages, 1))
            : 1;

    const items = filtered.slice(
        (page - 1) * pageSize,
        page * pageSize
    );

    // Pagination
    function pageHref(value: number) {
        return `${base}?${new URLSearchParams({
            date,
            q,
            filter,
            page: String(value)
        })}`;
    }

    // Slot Details Navigation
    function slotHref(slotId: number) {
        return `${base}/${slotId}?${new URLSearchParams({
            date,
            q,
            filter,
            page: String(page)
        })}`;
    }

    // Availability Summary
    const scheduled = doctors.filter(
        doctor => doctor.slots.length > 0
    ).length;

    const available = doctors.reduce(
        (total, doctor) => total + doctor.slots.filter(
            slot => isAvailable(doctor, slot, date, now)
        ).length,
        0
    );

    const booked = doctors.reduce(
        (total, doctor) => total + doctor.slots.filter(
            slot => slot.status === "BOOKED"
        ).length,
        0
    );

    return (
        <main className="mx-auto max-w-[1440px] px-5 pb-12 sm:px-8 lg:px-[60px]">
            <div className="grid items-start gap-6 lg:grid-cols-[220px_minmax(0,1fr)]">
                <WorkspaceSidebar role="ADMIN" view="availability" />

                <div className="min-w-0 space-y-6">
                    <header>
                        <h1 className="text-3xl font-bold text-heading">
                            Doctor availability
                        </h1>
                        <p className="mt-2 text-sm text-muted">
                            Monitor daily doctor schedules and appointment slots.
                        </p>
                    </header>

                    {/* Date and Search Filters */}
                    <section className="rounded-2xl border border-line bg-surface p-5">
                        <form
                            key={JSON.stringify([date, q, filter])}
                            action={base}
                            method="get"
                            className="grid items-end gap-4 sm:grid-cols-2 xl:grid-cols-4"
                        >
                            <FormInput
                                id="monitor-date"
                                name="date"
                                label="Date"
                                type="date"
                                defaultValue={date}
                                required
                            />

                            <FormInput
                                id="monitor-search"
                                name="q"
                                label="Search doctor"
                                placeholder="Name or specialization"
                                defaultValue={q}
                                maxLength={100}
                            />

                            <div>
                                <label
                                    htmlFor="availability-filter"
                                    className="mb-2 block text-sm font-semibold text-heading"
                                >
                                    Schedule status
                                </label>
                                <select
                                    id="availability-filter"
                                    name="filter"
                                    defaultValue={filter}
                                    className="h-12 w-full rounded-lg border border-line bg-surface px-4 text-sm"
                                >
                                    <option value="all">All doctors</option>
                                    <option value="scheduled">Scheduled</option>
                                    <option value="unscheduled">No slots scheduled</option>
                                    <option value="inactive">Inactive or unverified</option>
                                </select>
                            </div>

                            <button type="submit" className="btn-primary">
                                Apply filters
                            </button>
                        </form>
                    </section>

                    {/* Error State */}
                    {error ? (
                        <section
                            role="alert"
                            className="rounded-2xl border border-line bg-surface p-6"
                        >
                            <p className="text-sm text-red-700">
                                {error}
                            </p>
                            <Link
                                href={validation.success ? pageHref(page) : base}
                                className="btn-secondary mt-4"
                            >
                                Try again
                            </Link>
                        </section>
                    ) : data && (
                        <>
                            {/* Summary Cards */}
                            <div className="grid grid-cols-2 gap-4 xl:grid-cols-4">
                                <SummaryCard
                                    label="Doctor profiles"
                                    value={doctors.length}
                                />
                                <SummaryCard
                                    label="Scheduled doctors"
                                    value={scheduled}
                                />
                                <SummaryCard
                                    label="Available slots"
                                    value={available}
                                />
                                <SummaryCard
                                    label="Booked slots"
                                    value={booked}
                                />
                            </div>

                            {/* Doctor Availability List */}
                            <section className="rounded-2xl border border-line bg-surface p-6">
                                <div className="flex flex-wrap items-center justify-between gap-3">
                                    <h2 className="text-xl font-bold text-heading">
                                        Schedule · {dateLabel(date)}
                                    </h2>
                                    <span className="text-sm text-muted">
                                        {filtered.length} doctors
                                    </span>
                                </div>

                                {!items.length ? (
                                    <p className="py-10 text-center text-sm text-muted">
                                        No doctors match your filters.
                                    </p>
                                ) : (
                                    <div className="mt-5 space-y-4">
                                        {items.map(doctor => {
                                            const availableSlots = doctor.slots.filter(
                                                slot => isAvailable(doctor, slot, date, now)
                                            ).length;

                                            const bookedSlots = doctor.slots.filter(
                                                slot => slot.status === "BOOKED"
                                            ).length;

                                            const accountActive =
                                                doctor.isActive &&
                                                doctor.isEmailVerified;

                                            return (
                                                <article
                                                    key={doctor.doctorid}
                                                    id={`doctor-${doctor.doctorid}`}
                                                    className="scroll-mt-24 rounded-xl border border-line bg-page p-4"
                                                >
                                                    {/* Doctor Information */}
                                                    <div className="flex flex-wrap items-center justify-between gap-3">
                                                        <div>
                                                            <h3 className="font-bold text-heading">
                                                                {doctor.fullname}
                                                            </h3>
                                                            <p className="mt-1 text-sm text-muted">
                                                                {doctor.specialization}
                                                                {" · Doctor ID: "}
                                                                {doctor.doctorid}
                                                            </p>
                                                        </div>

                                                        <span className={`rounded-full px-3 py-1 text-xs font-semibold ${
                                                            accountActive
                                                                ? "bg-green-50 text-green-700"
                                                                : "bg-red-50 text-red-700"
                                                        }`}>
                                                            {!doctor.isActive
                                                                ? "Inactive"
                                                                : !doctor.isEmailVerified
                                                                    ? "Unverified"
                                                                    : "Active"}
                                                        </span>
                                                    </div>

                                                    {/* Slot Summary */}
                                                    <div className="mt-4 flex flex-wrap gap-2">
                                                        <span className="rounded-full border border-line bg-surface px-3 py-1 text-xs font-semibold">
                                                            {doctor.slots.length} scheduled
                                                        </span>

                                                        <span className="rounded-full bg-green-50 px-3 py-1 text-xs font-semibold text-green-700">
                                                            {availableSlots} available
                                                        </span>

                                                        <span className="rounded-full bg-hero px-3 py-1 text-xs font-semibold text-teal-700">
                                                            {bookedSlots} booked
                                                        </span>
                                                    </div>

                                                    {/* Individual Time Slots */}
                                                    {doctor.slots.length ? (
                                                        <details
                                                            className="mt-4"
                                                            open={expandedDoctorId === doctor.doctorid}
                                                        >
                                                            <summary className="cursor-pointer text-sm font-semibold text-brand">
                                                                View time slots
                                                            </summary>

                                                            <div className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-3 xl:grid-cols-4">
                                                                {doctor.slots.map(slot => {
                                                                    const open = isAvailable(
                                                                        doctor,
                                                                        slot,
                                                                        date,
                                                                        now
                                                                    );

                                                                    const statusLabel =
                                                                        slot.status === "BOOKED"
                                                                            ? "Booked"
                                                                            : open
                                                                                ? "Available"
                                                                                : "Unavailable";

                                                                    return (
                                                                        <Link
                                                                            key={slot.slotid}
                                                                            href={slotHref(slot.slotid)}
                                                                            prefetch={false}
                                                                            aria-label={`View slot ${slot.slotid} details for ${doctor.fullname}, ${timeLabel(slot.start_time)} to ${timeLabel(slot.end_time)}`}
                                                                            className={`block rounded-lg border p-3 text-center transition-colors hover:border-brand focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand ${
                                                                                slot.status === "BOOKED"
                                                                                    ? "border-line bg-hero text-heading"
                                                                                    : open
                                                                                        ? "border-green-200 bg-green-50 text-green-800"
                                                                                        : "border-line bg-surface text-muted"
                                                                            }`}
                                                                        >
                                                                            <p className="text-xs font-semibold">
                                                                                {timeLabel(slot.start_time)}
                                                                            </p>
                                                                            <p className="mt-1 text-xs">
                                                                                {timeLabel(slot.end_time)}
                                                                            </p>
                                                                            <p className="mt-2 text-xs font-semibold">
                                                                                {statusLabel}
                                                                            </p>
                                                                            <span className="mt-3 inline-block text-xs font-semibold underline underline-offset-2">
                                                                                View details →
                                                                            </span>
                                                                        </Link>
                                                                    );
                                                                })}
                                                            </div>
                                                        </details>
                                                    ) : (
                                                        <p className="mt-4 text-sm text-muted">
                                                            No slots scheduled for this date.
                                                        </p>
                                                    )}
                                                </article>
                                            );
                                        })}
                                    </div>
                                )}

                                {/* Pagination */}
                                {totalPages > 1 && (
                                    <div className="mt-6 flex flex-wrap items-center justify-between gap-3">
                                        <p className="text-sm text-muted">
                                            Page {page} of {totalPages}
                                        </p>
                                        <div className="flex gap-2">
                                            {page > 1 && (
                                                <Link
                                                    className="btn-secondary"
                                                    href={pageHref(page - 1)}
                                                >
                                                    Previous
                                                </Link>
                                            )}
                                            {page < totalPages && (
                                                <Link
                                                    className="btn-secondary"
                                                    href={pageHref(page + 1)}
                                                >
                                                    Next
                                                </Link>
                                            )}
                                        </div>
                                    </div>
                                )}
                            </section>
                        </>
                    )}
                </div>
            </div>
        </main>
    );
}

export default function Page(props: Props) {
    return (
        <Suspense
            fallback={
                <p className="p-10 text-center text-muted">
                    Loading doctor availability...
                </p>
            }
        >
            <AdminAvailabilityContent {...props} />
        </Suspense>
    );
}