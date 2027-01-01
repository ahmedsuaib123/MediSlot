"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import {
    useEffect,
    useRef,
    useState,
    useTransition,
    type FormEvent
} from "react";
import ConfirmDialog from "@/custom_components/ConfirmDialog";
import {
    adminDoctorCreateSchema,
    adminDoctorUpdateSchema,
    bloodGroups
} from "@/validations/admin-doctor.schema";

export type AdminDoctor = {
    doctorid: number;
    specialization: string;
    consultationFee: number;
    experienceYear: number;
    availableSlots: number;
    bookedSlots: number;
    user: {
        userid: number;
        fullname: string;
        email: string;
        contact: string;
        age: number | null;
        gender: string | null;
        bloodgroup: string | null;
        isActive: boolean;
        isEmailVerified: boolean;
    };
};

type Props = {
    items: AdminDoctor[];
    q: string;
    page: number;
    total: number;
    totalPages: number;
};

type FieldName = keyof typeof adminDoctorCreateSchema.shape;
type FieldErrors = Partial<Record<FieldName, string>>;

type DoctorDetailsResponse = {
    doctorid: number;
    created_at?: string | null;
    updated_at?: string | null;
    user: {
        userid: number;
        contact: string | null;
        isEmailVerified: boolean;
    };
};

type DetailsResult = {
    source: AdminDoctor;
    attempt: number;
} & (
    | { status: "success"; details: DoctorDetailsResponse }
    | { status: "error"; message: string }
);

const inputClass = "mt-2 block w-full rounded-lg border border-line bg-page px-4 py-3 font-normal";
const base = "/admin/doctors";

// Format date in Bangladesh timezone
function formatProfileDate(value?: string | null) {
    if (!value) return "—";

    const date = new Date(value);
    if (Number.isNaN(date.getTime())) return "—";

    return new Intl.DateTimeFormat("en-GB", {
        dateStyle: "medium",
        timeZone: "Asia/Dhaka"
    }).format(date);
}

// Fetch doctor details when expanded
function DoctorDetailsContent({ doctor }: { doctor: AdminDoctor }) {
    const [attempt, setAttempt] = useState(0);
    const [result, setResult] = useState<DetailsResult | null>(null);

    const current = result?.source === doctor && result.attempt === attempt
        ? result
        : null;

    const details = current?.status === "success"
        ? current.details
        : null;

    useEffect(() => {
        const controller = new AbortController();

        async function loadDetails() {
            try {
                const response = await fetch(
                    `/api/admin/doctors/${doctor.doctorid}`,
                    {
                        method: "GET",
                        cache: "no-store",
                        signal: controller.signal
                    }
                );

                const data = await response.json().catch(() => null);

                if (!response.ok) {
                    throw new Error(
                        typeof data?.message === "string"
                            ? data.message
                            : "Unable to load doctor details."
                    );
                }

                if (
                    data?.doctorid !== doctor.doctorid ||
                    data?.user?.userid !== doctor.user.userid ||
                    typeof data.user.isEmailVerified !== "boolean" ||
                    (data.user.contact !== null &&
                        typeof data.user.contact !== "string")
                ) {
                    throw new Error("Invalid doctor details response.");
                }

                if (!controller.signal.aborted) {
                    setResult({
                        source: doctor,
                        attempt,
                        status: "success",
                        details: data
                    });
                }
            } catch (error) {
                if (controller.signal.aborted) return;

                setResult({
                    source: doctor,
                    attempt,
                    status: "error",
                    message: error instanceof Error
                        ? error.message
                        : "Unable to load doctor details."
                });
            }
        }

        void loadDetails();

        return () => controller.abort();
    }, [doctor, attempt]);

    const user = doctor.user;

    return (
        <div className="mt-3 space-y-3">
            {!current && (
                <p role="status" className="text-sm text-muted">
                    Loading doctor details...
                </p>
            )}

            {current?.status === "error" && (
                <div className="rounded-lg border border-red-200 bg-red-50 p-3">
                    <p role="alert" className="text-sm text-red-700">
                        {current.message}
                    </p>
                    <p className="mt-2 text-xs text-muted">
                        Showing information from the doctor list.
                    </p>
                    <button
                        type="button"
                        className="mt-2 text-sm font-semibold text-brand"
                        onClick={() => setAttempt(previous => previous + 1)}
                    >
                        Try again
                    </button>
                </div>
            )}

            <div className="grid gap-2 text-muted sm:grid-cols-2">
                <p>User ID: #{details?.user.userid ?? user.userid}</p>
                <p>Phone: {(details ? details.user.contact : user.contact) || "—"}</p>
                <p>Age: {user.age ?? "—"}</p>
                <p>Gender: {user.gender || "—"}</p>
                <p>Blood group: {user.bloodgroup || "—"}</p>
                <p>
                    Email: {(details?.user.isEmailVerified ?? user.isEmailVerified)
                        ? "Verified"
                        : "Not verified"}
                </p>

                {details && (
                    <>
                        <p>Created: {formatProfileDate(details.created_at)}</p>
                        <p>Last updated: {formatProfileDate(details.updated_at)}</p>
                    </>
                )}
            </div>
        </div>
    );
}

// Expandable doctor details
function DoctorDetails({ doctor }: { doctor: AdminDoctor }) {
    const [open, setOpen] = useState(false);

    return (
        <details
            className="mt-4 border-t border-line pt-3 text-sm"
            onToggle={event => setOpen(event.currentTarget.open)}
        >
            <summary className="cursor-pointer font-semibold text-brand">
                {open ? "Hide details" : "View details"}
            </summary>

            {open && <DoctorDetailsContent doctor={doctor} />}
        </details>
    );
}

export default function AdminDoctors({
    items,
    q,
    page,
    total,
    totalPages
}: Props) {
    const router = useRouter();
    const requestLock = useRef(false);
    const formRef = useRef<HTMLElement>(null);

    const [form, setForm] = useState<"create" | AdminDoctor | null>(null);
    const [busy, setBusy] = useState(false);
    const [pending, startTransition] = useTransition();
    const [errors, setErrors] = useState<FieldErrors>({});
    const [confirmation, setConfirmation] = useState<AdminDoctor | null>(null);
    const [feedback, setFeedback] = useState<{
        error: boolean;
        message: string;
    } | null>(null);

    const editing = form && form !== "create" ? form : null;
    const disabled = busy || pending;

    useEffect(() => {
        if (form) {
            formRef.current?.scrollIntoView({
                behavior: "smooth",
                block: "start"
            });
        }
    }, [form]);

    // Pagination
    function pageHref(n: number) {
        return base + "?" + new URLSearchParams({
            page: String(n),
            q
        });
    }

    // Form management
    function openForm(value: "create" | AdminDoctor) {
        if (disabled) return;

        setErrors({});
        setFeedback(null);
        setForm(value);
    }

    function closeForm() {
        if (disabled) return;

        setForm(null);
        setErrors({});
        setFeedback(null);
    }

    function fieldProps(name: FieldName) {
        return {
            id: `doctor-${name}`,
            name,
            className: `mt-2 block w-full rounded-lg border bg-page px-4 py-3 font-normal outline-none transition ${
                errors[name]
                    ? "border-red-500 focus:ring-2 focus:ring-red-500/20"
                    : "border-line focus:border-brand focus:ring-2 focus:ring-brand/20"
            }`,
            "aria-invalid": Boolean(errors[name]),
            "aria-describedby": errors[name]
                ? `doctor-${name}-error`
                : undefined,
            onChange: () => {
                setErrors(previous => ({
                    ...previous,
                    [name]: undefined
                }));

                if (feedback?.error) {
                    setFeedback(null);
                }
            }
        };
    }

    function fieldError(name: FieldName) {
        return errors[name] ? (
            <span
                id={`doctor-${name}-error`}
                role="alert"
                className="mt-1.5 block text-xs font-normal text-red-600"
            >
                {errors[name]}
            </span>
        ) : null;
    }

    // Backend request
    async function send(
        url: string,
        method: string,
        body: object
    ) {
        if (requestLock.current || disabled) {
            return false;
        }

        requestLock.current = true;
        setBusy(true);
        setFeedback(null);

        try {
            const response = await fetch(url, {
                method,
                headers: {
                    "Content-Type": "application/json"
                },
                body: JSON.stringify(body)
            });

            const result = await response.json();

            if (!response.ok) {
                throw new Error(
                    result.message || "Request failed."
                );
            }

            setFeedback({
                error: false,
                message: result.message
            });

            startTransition(() => {
                router.refresh();
            });

            return true;
        } catch (error) {
            setFeedback({
                error: true,
                message: error instanceof Error
                    ? error.message
                    : "Request failed. Refresh before retrying."
            });

            startTransition(() => {
                router.refresh();
            });

            return false;
        } finally {
            requestLock.current = false;
            setBusy(false);
        }
    }

    // Create or update doctor
    async function save(event: FormEvent<HTMLFormElement>) {
        event.preventDefault();

        if (!form || disabled || requestLock.current) return;

        const fields = new FormData(event.currentTarget);

        const value = (name: string) =>
            String(fields.get(name) ?? "").trim();

        const professional = {
            specialization: value("specialization"),
            consultationFee: value("consultationFee"),
            experienceYear: value("experienceYear")
        };

        const validation = form === "create"
            ? adminDoctorCreateSchema.safeParse({
                fullname: value("fullname"),
                email: value("email"),
                contact: value("contact"),
                age: value("age"),
                gender: value("gender"),
                bloodgroup: value("bloodgroup"),
                password: String(fields.get("password") ?? ""),
                ...professional
            })
            : adminDoctorUpdateSchema.safeParse(professional);

        setFeedback(null);

        if (!validation.success) {
            const fieldErrors: FieldErrors = {};

            for (const issue of validation.error.issues) {
                const field = issue.path[0];

                if (
                    typeof field === "string" &&
                    field in adminDoctorCreateSchema.shape
                ) {
                    const key = field as FieldName;

                    if (!fieldErrors[key]) {
                        fieldErrors[key] = issue.message;
                    }
                }
            }

            setErrors(fieldErrors);
            return;
        }

        setErrors({});

        const ok = form === "create"
            ? await send(
                "/api/admin/doctors",
                "POST",
                validation.data
            )
            : await send(
                "/api/admin/doctors",
                "PATCH",
                {
                    id: form.doctorid,
                    ...validation.data
                }
            );

        if (ok) {
            setForm(null);
            setErrors({});
        }
    }

    // Activate or deactivate doctor
    function requestStatusChange(doctor: AdminDoctor) {
        const user = doctor.user;

        if (
            disabled ||
            (!user.isActive && !user.isEmailVerified)
        ) return;

        setFeedback(null);
        setConfirmation(doctor);
    }

    async function changeStatus(doctor: AdminDoctor) {
        const user = doctor.user;

        if (
            disabled ||
            requestLock.current ||
            (!user.isActive && !user.isEmailVerified)
        ) return;

        const action = user.isActive
            ? "deactivate"
            : "activate";

        await send("/api/admin/users", "PATCH", {
            id: user.userid,
            action
        });

        setConfirmation(null);
    }

    return (
        <div className="space-y-6">
            {/* Page actions */}
            <div className="flex flex-wrap items-center justify-between gap-3">
                <Link
                    href="/admin/users?role=DOCTOR"
                    className="text-sm font-semibold text-brand"
                >
                    Manage doctor accounts
                </Link>

                <button
                    type="button"
                    className="btn-primary"
                    disabled={disabled}
                    onClick={() => openForm("create")}
                >
                    + Add doctor
                </button>
            </div>

            {/* Feedback message */}
            {feedback && (
                <p
                    role={feedback.error ? "alert" : "status"}
                    className={`rounded-lg p-4 text-sm ${
                        feedback.error
                            ? "bg-red-50 text-red-700"
                            : "bg-emerald-50 text-emerald-800"
                    }`}
                >
                    {feedback.message}
                </p>
            )}

            {/* Create and edit form */}
            {form && (
                <section
                    ref={formRef}
                    className="scroll-mt-24 rounded-2xl border border-line bg-surface p-6"
                >
                    <h2 className="text-xl font-bold text-heading">
                        {editing
                            ? `Edit ${editing.user.fullname}`
                            : "Create doctor account"}
                    </h2>

                    <form
                        key={editing?.doctorid ?? "new"}
                        onSubmit={save}
                        noValidate
                        className="mt-5 space-y-5"
                    >
                        <fieldset
                            disabled={disabled}
                            className="grid gap-4 sm:grid-cols-2"
                        >
                            {form === "create" && (
                                <>
                                    {/* Full name */}
                                    <label className="text-sm font-semibold text-heading">
                                        Full name
                                        <input
                                            {...fieldProps("fullname")}
                                            placeholder="Enter full name"
                                            required
                                            maxLength={100}
                                        />
                                        {fieldError("fullname")}
                                    </label>

                                    {/* Email */}
                                    <label className="text-sm font-semibold text-heading">
                                        Email
                                        <input
                                            {...fieldProps("email")}
                                            type="email"
                                            placeholder="doctor@example.com"
                                            required
                                            maxLength={150}
                                        />
                                        {fieldError("email")}
                                    </label>

                                    {/* Contact */}
                                    <label className="text-sm font-semibold text-heading">
                                        Contact number
                                        <input
                                            {...fieldProps("contact")}
                                            type="tel"
                                            placeholder="01XXXXXXXXX"
                                            required
                                            maxLength={20}
                                        />
                                        {fieldError("contact")}
                                    </label>

                                    {/* Age */}
                                    <label className="text-sm font-semibold text-heading">
                                        Age
                                        <input
                                            {...fieldProps("age")}
                                            type="number"
                                            placeholder="Enter age"
                                            required
                                            min={1}
                                            max={120}
                                            step={1}
                                        />
                                        {fieldError("age")}
                                    </label>

                                    {/* Gender */}
                                    <label className="text-sm font-semibold text-heading">
                                        Gender
                                        <select
                                            {...fieldProps("gender")}
                                            required
                                            defaultValue=""
                                        >
                                            <option value="" disabled>
                                                Select gender
                                            </option>
                                            <option value="male">Male</option>
                                            <option value="female">Female</option>
                                            <option value="others">Other</option>
                                        </select>
                                        {fieldError("gender")}
                                    </label>

                                    {/* Blood group */}
                                    <label className="text-sm font-semibold text-heading">
                                        Blood group
                                        <select
                                            {...fieldProps("bloodgroup")}
                                            required
                                            defaultValue=""
                                        >
                                            <option value="" disabled>
                                                Select blood group
                                            </option>
                                            {bloodGroups.map(group => (
                                                <option key={group} value={group}>
                                                    {group}
                                                </option>
                                            ))}
                                        </select>
                                        {fieldError("bloodgroup")}
                                    </label>

                                    {/* Initial password */}
                                    <label className="text-sm font-semibold text-heading">
                                        Initial password
                                        <input
                                            {...fieldProps("password")}
                                            type="password"
                                            placeholder="Enter initial password"
                                            autoComplete="new-password"
                                            required
                                            minLength={8}
                                            maxLength={20}
                                        />
                                        {fieldError("password")}
                                    </label>
                                </>
                            )}

                            {/* Specialization */}
                            <label className="text-sm font-semibold text-heading">
                                Specialization
                                <input
                                    {...fieldProps("specialization")}
                                    placeholder="e.g. Cardiology"
                                    required
                                    minLength={form === "create" ? 3 : 1}
                                    maxLength={50}
                                    defaultValue={editing?.specialization}
                                />
                                {fieldError("specialization")}
                            </label>

                            {/* Consultation fee */}
                            <label className="text-sm font-semibold text-heading">
                                Consultation fee (৳)
                                <input
                                    {...fieldProps("consultationFee")}
                                    type="number"
                                    placeholder="Enter fee"
                                    min={0}
                                    max={99999999.99}
                                    step="0.01"
                                    defaultValue={editing?.consultationFee}
                                    required
                                />
                                {fieldError("consultationFee")}
                            </label>

                            {/* Experience */}
                            <label className="text-sm font-semibold text-heading">
                                Experience (years)
                                <input
                                    {...fieldProps("experienceYear")}
                                    type="number"
                                    placeholder="Enter years of experience"
                                    min={0}
                                    max={100}
                                    step={1}
                                    defaultValue={editing?.experienceYear}
                                    required
                                />
                                {fieldError("experienceYear")}
                            </label>
                        </fieldset>

                        {form === "create" && (
                            <p className="text-sm text-muted">
                                The doctor must verify their email before signing in.
                                Share the initial password securely.
                            </p>
                        )}

                        {/* Form actions */}
                        <div className="flex flex-wrap gap-3">
                            <button
                                type="submit"
                                className="btn-primary"
                                disabled={disabled}
                            >
                                {busy
                                    ? "Saving..."
                                    : editing
                                        ? "Save changes"
                                        : "Create doctor"}
                            </button>

                            <button
                                type="button"
                                className="btn-secondary"
                                disabled={disabled}
                                onClick={closeForm}
                            >
                                Cancel
                            </button>
                        </div>
                    </form>
                </section>
            )}

            {/* Doctor listing */}
            <section className="rounded-2xl border border-line bg-surface p-5 sm:p-6">
                {/* Search */}
                <form
                    action={base}
                    method="get"
                    className="flex flex-wrap items-end gap-3"
                >
                    <label className="min-w-[200px] flex-1 text-sm font-semibold text-heading">
                        Search doctors
                        <input
                            name="q"
                            maxLength={100}
                            defaultValue={q}
                            placeholder="Name, email, specialization or doctor ID"
                            className={inputClass}
                        />
                    </label>

                    <button type="submit" className="btn-primary">
                        Search
                    </button>

                    <Link href={base} className="btn-secondary">
                        Clear
                    </Link>
                </form>

                <p className="my-5 text-sm text-muted">
                    {total} matching doctor profiles
                </p>

                {!items.length && (
                    <p className="py-4 text-muted">
                        No doctor profiles found.
                    </p>
                )}

                {/* Doctor cards */}
                <div className="grid gap-4">
                    {items.map(doctor => {
                        const user = doctor.user;

                        return (
                            <article
                                key={doctor.doctorid}
                                className="rounded-xl border border-line bg-page p-5"
                            >
                                {/* Name and status */}
                                <div className="flex flex-wrap items-start justify-between gap-3">
                                    <div>
                                        <h3 className="font-bold text-heading">
                                            {user.fullname}
                                        </h3>

                                        <p className="mt-1 text-sm text-muted">
                                            {doctor.specialization} · Doctor #{doctor.doctorid}
                                        </p>

                                        <p className="mt-1 break-all text-xs text-muted">
                                            {user.email}
                                        </p>
                                    </div>

                                    <div className="flex flex-wrap gap-2">
                                        <span
                                            className={`rounded-full px-3 py-1 text-xs font-semibold ${
                                                user.isActive
                                                    ? "bg-emerald-50 text-emerald-800"
                                                    : "bg-red-50 text-red-700"
                                            }`}
                                        >
                                            {user.isActive ? "Active" : "Inactive"}
                                        </span>

                                        {!user.isEmailVerified && (
                                            <span className="rounded-full bg-amber-50 px-3 py-1 text-xs font-semibold text-amber-800">
                                                Email pending
                                            </span>
                                        )}
                                    </div>
                                </div>

                                {/* Professional and availability overview */}
                                <dl className="mt-4 grid gap-3 text-sm sm:grid-cols-2 lg:grid-cols-4">
                                    <div>
                                        <dt className="text-muted">
                                            Consultation fee
                                        </dt>
                                        <dd className="mt-1 font-bold text-heading">
                                            ৳{Number(doctor.consultationFee).toLocaleString("en-US")}
                                        </dd>
                                    </div>

                                    <div>
                                        <dt className="text-muted">
                                            Experience
                                        </dt>
                                        <dd className="mt-1 font-bold text-heading">
                                            {doctor.experienceYear} years
                                        </dd>
                                    </div>

                                    <div>
                                        <dt className="text-muted">
                                            Future available slots
                                        </dt>
                                        <dd className="mt-1 font-bold text-heading">
                                            {doctor.availableSlots}
                                        </dd>
                                    </div>

                                    <div>
                                        <dt className="text-muted">
                                            Future booked slots
                                        </dt>
                                        <dd className="mt-1 font-bold text-heading">
                                            {doctor.bookedSlots}
                                        </dd>
                                    </div>
                                </dl>

                                {(!user.isActive || !user.isEmailVerified) && (
                                    <p className="mt-3 text-xs text-muted">
                                        Not visible in the public doctor directory.
                                    </p>
                                )}

                                {/* Doctor details */}
                                <DoctorDetails doctor={doctor} />

                                {/* Management actions */}
                                <div className="mt-4 flex flex-wrap gap-2">
                                    <button
                                        type="button"
                                        className="btn-secondary"
                                        disabled={disabled}
                                        onClick={() => openForm(doctor)}
                                    >
                                        Edit doctor
                                    </button>

                                    <button
                                        type="button"
                                        disabled={
                                            disabled ||
                                            (!user.isActive && !user.isEmailVerified)
                                        }
                                        title={
                                            !user.isActive && !user.isEmailVerified
                                                ? "Email verification required"
                                                : undefined
                                        }
                                        onClick={() => requestStatusChange(doctor)}
                                        className={`rounded-lg border px-4 py-2 text-sm font-semibold transition disabled:cursor-not-allowed disabled:opacity-50 ${
                                            user.isActive
                                                ? "border-red-200 text-red-700 hover:bg-red-50"
                                                : "border-emerald-200 text-emerald-800 hover:bg-emerald-50"
                                        }`}
                                    >
                                        {user.isActive ? "Deactivate" : "Activate"}
                                    </button>
                                </div>
                            </article>
                        );
                    })}
                </div>

                {/* Pagination */}
                <div className="mt-5 flex flex-wrap items-center justify-between gap-3 border-t border-line pt-4">
                    <span className="text-sm text-muted">
                        Page {page} of {Math.max(1, totalPages)}
                    </span>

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
            </section>

            {/* Account status confirmation */}
            <ConfirmDialog
                open={confirmation !== null}
                title={
                    confirmation?.user.isActive
                        ? "Deactivate doctor?"
                        : "Activate doctor?"
                }
                description={
                    confirmation
                        ? confirmation.user.isActive
                            ? `Are you sure you want to deactivate ${confirmation.user.fullname}'s account? They will lose account access. Existing appointments are not automatically cancelled. Accounts inactive for 30 days may be deleted or anonymized.`
                            : `Are you sure you want to activate ${confirmation.user.fullname}'s account?`
                        : ""
                }
                confirmLabel={
                    confirmation?.user.isActive
                        ? "Deactivate doctor"
                        : "Activate doctor"
                }
                cancelLabel="Cancel"
                loadingLabel="Updating..."
                loading={busy}
                onClose={() => {
                    if (!requestLock.current) {
                        setConfirmation(null);
                    }
                }}
                onConfirm={() => {
                    if (confirmation) {
                        void changeStatus(confirmation);
                    }
                }}
            />
        </div>
    );
}