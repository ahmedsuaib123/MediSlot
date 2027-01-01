import axios from "axios";
import Link from "next/link";
import { Suspense } from "react";
import { notFound, redirect } from "next/navigation";
import { z } from "zod";
import { backend, getSession } from "@/services/session";
import WorkspaceSidebar from "@/custom_components/WorkspaceSidebar";

type Props = {
    params: Promise<{ id: string }>;
    searchParams: Promise<
        Record<string, string | string[] | undefined>
    >;
};

const base = "/admin/availability";

// Validate Backend Response
const slotSchema = z.object({
    slotid: z.number().int().positive(),
    doctorid: z.number().int().positive(),
    doctorname: z.string(),
    slotDate: z.iso.date(),
    start_time: z.string().regex(
        /^([01]\d|2[0-3]):[0-5]\d(?::[0-5]\d(?:\.\d+)?)?$/
    ),
    end_time: z.string().regex(
        /^([01]\d|2[0-3]):[0-5]\d(?::[0-5]\d(?:\.\d+)?)?$/
    ),
    status: z.string().min(1)
});

type SlotDetails = z.infer<typeof slotSchema>;

// Format Date
function formatDate(date: string) {
    return new Intl.DateTimeFormat("en-GB", {
        day: "numeric",
        month: "long",
        year: "numeric",
        timeZone: "Asia/Dhaka"
    }).format(
        new Date(`${date}T00:00:00+06:00`)
    );
}

// Format Time
function formatTime(time: string) {
    const [hour, minute] = time.split(":").map(Number);
    const period = hour >= 12 ? "PM" : "AM";

    return `${hour % 12 || 12}:${String(minute).padStart(2, "0")} ${period}`;
}

// Calculate Slot Duration
function getDuration(startTime: string, endTime: string) {
    const [startHour, startMinute] =
        startTime.split(":").map(Number);

    const [endHour, endMinute] =
        endTime.split(":").map(Number);

    return (
        endHour * 60 + endMinute -
        (startHour * 60 + startMinute)
    );
}

// Slot Status Badge
function StatusBadge({ status }: { status: string }) {
    const color =
        status === "AVAILABLE"
            ? "bg-emerald-50 text-emerald-800"
            : status === "BOOKED"
                ? "bg-amber-50 text-amber-800"
                : "bg-hero text-heading";

    return (
        <span className={`rounded-full px-3 py-1 text-xs font-semibold ${color}`}>
            {status.replaceAll("_", " ")}
        </span>
    );
}

// Slot Details
async function SlotContent({ params, searchParams }: Props) {
    const { id } = await params;
    const slotId = Number(id);

    // Validate Slot ID
    if (
        !/^[1-9]\d*$/.test(id) ||
        !Number.isSafeInteger(slotId) ||
        slotId > 2147483647
    ) {
        notFound();
    }

    // Authentication
    const session = await getSession();

    if (!session) {
        redirect("/login");
    }

    // Admin Authorization
    if (session.account.role !== "ADMIN") {
        redirect(
            session.account.role === "DOCTOR"
                ? "/doctor/dashboard"
                : "/patient/dashboard"
        );
    }

    const query = await searchParams;

    const single = (key: string) =>
        typeof query[key] === "string"
            ? query[key]
            : undefined;

    let slot: SlotDetails | null = null;
    let errorMessage = "";

    try {
        // Retrieve Individual Slot Details
        const response = await backend.get(
            `/slots/${slotId}`,
            {
                headers: {
                    Authorization: `Bearer ${session.token}`
                }
            }
        );

        const validation = slotSchema.safeParse(response.data);

        if (
            !validation.success ||
            validation.data.slotid !== slotId
        ) {
            errorMessage = "Unable to verify slot information.";
        } else {
            slot = validation.data;
        }
    } catch (error) {
        if (axios.isAxiosError(error)) {
            const status = error.response?.status;

            if (status === 404) {
                notFound();
            }

            if (status === 401) {
                redirect("/login");
            }

            if (status === 403) {
                errorMessage = "Administrator access is required.";
            } else {
                errorMessage = "Unable to load slot details. Please try again.";
            }
        } else {
            errorMessage = "Unable to load slot details. Please try again.";
        }
    }

    // Restore Availability Filters
    const requestedDate = single("date");
    const dateValidation = z.iso.date().safeParse(requestedDate);

    const returnDate = dateValidation.success
        ? dateValidation.data
        : slot?.slotDate;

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

    const page = Number.isSafeInteger(requestedPage) &&
        requestedPage > 0
        ? requestedPage
        : 1;

    const returnParams = new URLSearchParams({
        q,
        filter,
        page: String(page)
    });

    if (returnDate) {
        returnParams.set("date", returnDate);
    }

    // Preserve Selected Date and Pagination During Retry
    const retryHref = `${base}/${slotId}?${returnParams.toString()}`;

    // Reopen Selected Doctor When Returning
    if (slot) {
        returnParams.set("doctorId", String(slot.doctorid));
    }

    const backHref =
        `${base}?${returnParams.toString()}` +
        (slot ? `#doctor-${slot.doctorid}` : "");

    const duration = slot
        ? getDuration(slot.start_time, slot.end_time)
        : 0;

    return (
        <main className="mx-auto max-w-[1440px] px-5 py-8 sm:px-8 lg:px-[60px]">
            {/* Breadcrumb */}
            <div className="mb-5 flex flex-wrap items-center gap-2 text-sm text-muted">
                <Link href="/admin/dashboard">
                    Admin
                </Link>

                <span>›</span>

                <Link href={backHref}>
                    Availability
                </Link>

                <span>›</span>

                <span className="font-semibold text-heading">
                    Slot details
                </span>
            </div>

            <div className="grid items-start gap-6 lg:grid-cols-[220px_minmax(0,1fr)]">
                <WorkspaceSidebar
                    role="ADMIN"
                    view="availability"
                />

                <div className="min-w-0 space-y-6">
                    {/* Page Header */}
                    <header className="flex flex-wrap items-center justify-between gap-4">
                        <div>
                            <h1 className="text-3xl font-bold text-heading">
                                Slot details
                            </h1>

                            <p className="mt-2 text-sm text-muted">
                                All dates and times are for Bangladesh.
                            </p>
                        </div>

                        <Link
                            href={backHref}
                            className="btn-secondary"
                        >
                            Back to availability
                        </Link>
                    </header>

                    {/* Error State */}
                    {errorMessage && (
                        <section className="rounded-2xl border border-line bg-surface p-6">
                            <p
                                role="alert"
                                className="text-sm text-red-600"
                            >
                                {errorMessage}
                            </p>

                            <a
                                href={retryHref}
                                className="btn-secondary mt-4"
                            >
                                Try again
                            </a>
                        </section>
                    )}

                    {/* Slot Information */}
                    {slot && (
                        <section className="rounded-2xl border border-line bg-surface p-6">
                            <div className="flex flex-wrap items-start justify-between gap-3 border-b border-line pb-5">
                                <div>
                                    <h2 className="text-xl font-bold text-heading">
                                        {slot.doctorname}
                                    </h2>

                                    <p className="mt-1 text-sm text-muted">
                                        Doctor #{slot.doctorid}
                                    </p>
                                </div>

                                <StatusBadge status={slot.status} />
                            </div>

                            <dl className="mt-6 grid gap-6 sm:grid-cols-2">
                                <div>
                                    <dt className="text-xs font-semibold uppercase text-muted">
                                        Slot ID
                                    </dt>

                                    <dd className="mt-2 font-semibold text-heading">
                                        #{slot.slotid}
                                    </dd>
                                </div>

                                <div>
                                    <dt className="text-xs font-semibold uppercase text-muted">
                                        Appointment date
                                    </dt>

                                    <dd className="mt-2 font-semibold text-heading">
                                        {formatDate(slot.slotDate)}
                                    </dd>
                                </div>

                                <div>
                                    <dt className="text-xs font-semibold uppercase text-muted">
                                        Start time
                                    </dt>

                                    <dd className="mt-2 font-semibold text-heading">
                                        {formatTime(slot.start_time)}
                                    </dd>
                                </div>

                                <div>
                                    <dt className="text-xs font-semibold uppercase text-muted">
                                        End time
                                    </dt>

                                    <dd className="mt-2 font-semibold text-heading">
                                        {formatTime(slot.end_time)}
                                    </dd>
                                </div>

                                <div>
                                    <dt className="text-xs font-semibold uppercase text-muted">
                                        Duration
                                    </dt>

                                    <dd className="mt-2 font-semibold text-heading">
                                        {duration > 0
                                            ? `${duration} minutes`
                                            : "Unavailable"}
                                    </dd>
                                </div>

                                <div>
                                    <dt className="text-xs font-semibold uppercase text-muted">
                                        Recorded slot status
                                    </dt>

                                    <dd className="mt-2">
                                        <StatusBadge status={slot.status} />
                                    </dd>
                                </div>
                            </dl>

                            <div className="mt-6 flex flex-wrap justify-end gap-3 border-t border-line pt-5">
                                <Link
                                    href="/admin/doctors"
                                    className="btn-secondary"
                                >
                                    View doctors
                                </Link>

                                <Link
                                    href="/admin/appointments"
                                    className="btn-primary"
                                >
                                    View appointments
                                </Link>
                            </div>
                        </section>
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
                    Loading slot details...
                </p>
            }
        >
            <SlotContent {...props} />
        </Suspense>
    );
}