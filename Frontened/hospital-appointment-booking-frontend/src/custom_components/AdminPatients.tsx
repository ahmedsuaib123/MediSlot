"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useRef, useState, useTransition, type FormEvent } from "react";
import { patientProfileSchema } from "@/validations/form.schema";
import AdminPatientCreateForm from "@/custom_components/AdminPatientCreateForm";

export type AdminPatient = {
    patientid: number;
    address: string | null;
    emergencyContact: string | null;
    user: {
        userid: number;
        fullname: string;
        email: string;
        contact: string;
        isActive: boolean;
        isEmailVerified: boolean;
    };
    appointments: {
        total: number;
        booked: number;
        completed: number;
        cancelled: number;
        noShow: number;
    };
};

type Props = {
    items: AdminPatient[];
    q: string;
    page: number;
    total: number;
    totalPages: number;
};

type FieldErrors = {
    address?: string;
    emergencyContact?: string;
};

type Feedback = {
    patientId: number;
    error: boolean;
    message: string;
};

const inputClass = "mt-2 w-full rounded-lg border border-line bg-page px-4 py-3 font-normal";

function fieldClass(error?: string) {
    return `mt-2 w-full rounded-lg border bg-page px-4 py-3 font-normal outline-none transition disabled:opacity-60 ${
        error
            ? "border-red-500 focus:ring-2 focus:ring-red-500/20"
            : "border-line focus:border-brand focus:ring-2 focus:ring-brand/20"
    }`;
}

export default function AdminPatients({
    items,
    q,
    page,
    total,
    totalPages
}: Props) {
    const router = useRouter();
    const requestLock = useRef(false);
    const [editing, setEditing] = useState<number | null>(null);
    const [busy, setBusy] = useState(false);
    const [pending, startTransition] = useTransition();
    const [feedback, setFeedback] = useState<Feedback | null>(null);
    const [errors, setErrors] = useState<FieldErrors>({});

    const disabled = busy || pending;

    const pageHref = (n: number) =>
        "/admin/patients?" +
        new URLSearchParams({
            page: String(n),
            q
        }).toString();

    function clearFieldError(field: keyof FieldErrors) {
        setErrors(previous => ({
            ...previous,
            [field]: undefined
        }));

        setFeedback(null);
    }

    function closeEditor() {
        if (disabled) return;

        setEditing(null);
        setErrors({});
        setFeedback(null);
    }

    function openEditor(id: number) {
        if (disabled) return;

        setEditing(id);
        setErrors({});
        setFeedback(null);
    }

    async function save(
        event: FormEvent<HTMLFormElement>,
        id: number
    ) {
        event.preventDefault();

        if (requestLock.current || disabled) return;

        const form = new FormData(event.currentTarget);

        const validation = patientProfileSchema.safeParse({
            address: String(form.get("address") ?? ""),
            emergencyContact: String(form.get("emergencyContact") ?? "")
        });

        setFeedback(null);

        if (!validation.success) {
            const fieldErrors: FieldErrors = {};

            for (const issue of validation.error.issues) {
                const field = issue.path[0];

                if (
                    (field === "address" || field === "emergencyContact") &&
                    !fieldErrors[field]
                ) {
                    fieldErrors[field] = issue.message;
                }
            }

            setErrors(fieldErrors);
            return;
        }

        setErrors({});
        requestLock.current = true;
        setBusy(true);

        try {
            const response = await fetch("/api/admin/patients", {
                method: "PATCH",
                headers: {
                    "Content-Type": "application/json"
                },
                body: JSON.stringify({
                    id,
                    address: validation.data.address,
                    emergencyContact: validation.data.emergencyContact
                })
            });

            const data = await response.json();

            if (!response.ok) {
                throw new Error(
                    data.message || "Unable to update profile."
                );
            }

            setFeedback({
                patientId: id,
                error: false,
                message: data.message || "Patient profile updated successfully."
            });

            setEditing(null);

            startTransition(() => {
                router.refresh();
            });
        } catch (error) {
            setFeedback({
                patientId: id,
                error: true,
                message: error instanceof Error
                    ? error.message
                    : "Unable to update profile."
            });
        } finally {
            requestLock.current = false;
            setBusy(false);
        }
    }

    return (
        <section className="rounded-2xl border border-line bg-surface p-5 sm:p-6">
            {/* Create Patient */}
            <AdminPatientCreateForm disabled={disabled} />

            {/* Search */}
            <form
                action="/admin/patients"
                method="get"
                className="flex flex-wrap items-end gap-3"
            >
                <label className="min-w-[200px] flex-1 text-sm font-semibold text-heading">
                    Search patients

                    <input
                        name="q"
                        defaultValue={q}
                        maxLength={100}
                        placeholder="Name, email, phone or ID"
                        className={inputClass}
                    />
                </label>

                <button className="btn-primary" type="submit">
                    Search
                </button>

                <Link href="/admin/patients" className="btn-secondary">
                    Clear
                </Link>
            </form>

            <div className="my-5 flex flex-wrap items-center justify-between gap-3 text-sm">
                <span className="text-muted">
                    {total} matching patient profiles
                </span>

                <Link
                    href="/admin/users?role=PATIENT"
                    className="font-semibold text-brand"
                >
                    Manage patient accounts
                </Link>
            </div>

            {!items.length && (
                <p className="py-6 text-sm text-muted">
                    No patient profiles found.
                </p>
            )}

            {/* Patient Profiles */}
            <div className="space-y-4">
                {items.map(patient => {
                    const { user, appointments: a } = patient;
                    const isEditing = editing === patient.patientid;

                    const patientFeedback =
                        feedback?.patientId === patient.patientid
                            ? feedback
                            : null;

                    const addressId = `address-${patient.patientid}`;
                    const emergencyContactId = `emergency-${patient.patientid}`;

                    return (
                        <article
                            key={patient.patientid}
                            className="rounded-xl border border-line bg-page p-4 sm:p-5"
                        >
                            {/* Patient Information */}
                            <div className="flex flex-wrap items-start justify-between gap-3">
                                <div className="min-w-0">
                                    <h2 className="font-bold text-heading">
                                        {user.fullname}
                                    </h2>

                                    <p className="mt-1 break-all text-sm text-muted">
                                        {user.email}
                                    </p>

                                    <p className="mt-1 text-xs text-muted">
                                        Patient #{patient.patientid} · User #{user.userid}
                                    </p>
                                </div>

                                <span
                                    className={`rounded-full px-3 py-1 text-xs font-semibold ${
                                        user.isActive
                                            ? "bg-emerald-50 text-emerald-800"
                                            : "bg-red-50 text-red-700"
                                    }`}
                                >
                                    {user.isActive ? "Active" : "Inactive"}
                                </span>
                            </div>

                            {/* Appointment Statistics */}
                            <div className="mt-4 grid grid-cols-2 gap-2 sm:grid-cols-5">
                                {[
                                    ["Total", a.total],
                                    ["Booked", a.booked],
                                    ["Completed", a.completed],
                                    ["Cancelled", a.cancelled],
                                    ["No show", a.noShow]
                                ].map(([label, value]) => (
                                    <div
                                        key={label}
                                        className="rounded-lg border border-line bg-surface p-3"
                                    >
                                        <p className="text-xs text-muted">
                                            {label}
                                        </p>

                                        <p className="mt-1 text-lg font-bold text-heading">
                                            {value}
                                        </p>
                                    </div>
                                ))}
                            </div>

                            {/* Profile Details */}
                            <details className="mt-4 border-t border-line pt-3">
                                <summary className="cursor-pointer text-sm font-semibold text-brand">
                                    View profile details
                                </summary>

                                <dl className="mt-3 grid gap-3 text-sm sm:grid-cols-2">
                                    <div>
                                        <dt className="font-semibold">Phone</dt>
                                        <dd className="break-words text-muted">
                                            {user.contact || "—"}
                                        </dd>
                                    </div>

                                    <div>
                                        <dt className="font-semibold">
                                            Email verification
                                        </dt>

                                        <dd className="text-muted">
                                            {user.isEmailVerified
                                                ? "Verified"
                                                : "Not verified"}
                                        </dd>
                                    </div>

                                    <div>
                                        <dt className="font-semibold">
                                            Address
                                        </dt>

                                        <dd className="break-words text-muted">
                                            {patient.address || "—"}
                                        </dd>
                                    </div>

                                    <div>
                                        <dt className="font-semibold">
                                            Emergency contact
                                        </dt>

                                        <dd className="text-muted">
                                            {patient.emergencyContact || "—"}
                                        </dd>
                                    </div>
                                </dl>

                                <div className="mt-4 flex flex-wrap gap-2">
                                    <button
                                        type="button"
                                        disabled={disabled}
                                        className="btn-secondary"
                                        onClick={() => {
                                            if (isEditing) {
                                                closeEditor();
                                            } else {
                                                openEditor(patient.patientid);
                                            }
                                        }}
                                    >
                                        {isEditing
                                            ? "Close editor"
                                            : "Edit profile"}
                                    </button>

                                    <Link
                                        className="btn-secondary"
                                        href={`/admin/users?role=PATIENT&q=${user.userid}`}
                                    >
                                        Manage account
                                    </Link>
                                </div>

                                {/* Edit Profile */}
                                {isEditing && (
                                    <form
                                        noValidate
                                        className="mt-4 space-y-4 rounded-xl border border-line bg-surface p-4"
                                        onSubmit={event =>
                                            save(event, patient.patientid)
                                        }
                                    >
                                        <div>
                                            <label
                                                htmlFor={addressId}
                                                className="block text-sm font-semibold text-heading"
                                            >
                                                Address
                                            </label>

                                            <textarea
                                                id={addressId}
                                                name="address"
                                                rows={3}
                                                maxLength={1000}
                                                defaultValue={patient.address || ""}
                                                placeholder="Enter residential address"
                                                className={fieldClass(errors.address)}
                                                disabled={disabled}
                                                aria-invalid={Boolean(errors.address)}
                                                aria-describedby={
                                                    errors.address
                                                        ? `${addressId}-error`
                                                        : undefined
                                                }
                                                onChange={() =>
                                                    clearFieldError("address")
                                                }
                                            />

                                            {errors.address && (
                                                <p
                                                    id={`${addressId}-error`}
                                                    role="alert"
                                                    className="mt-1 text-xs text-red-600"
                                                >
                                                    {errors.address}
                                                </p>
                                            )}
                                        </div>

                                        <div>
                                            <label
                                                htmlFor={emergencyContactId}
                                                className="block text-sm font-semibold text-heading"
                                            >
                                                Emergency contact
                                            </label>

                                            <input
                                                id={emergencyContactId}
                                                name="emergencyContact"
                                                type="tel"
                                                maxLength={20}
                                                defaultValue={patient.emergencyContact || ""}
                                                placeholder="01XXXXXXXXX"
                                                className={fieldClass(errors.emergencyContact)}
                                                disabled={disabled}
                                                aria-invalid={Boolean(errors.emergencyContact)}
                                                aria-describedby={
                                                    errors.emergencyContact
                                                        ? `${emergencyContactId}-error`
                                                        : undefined
                                                }
                                                onChange={() =>
                                                    clearFieldError("emergencyContact")
                                                }
                                            />

                                            {errors.emergencyContact && (
                                                <p
                                                    id={`${emergencyContactId}-error`}
                                                    role="alert"
                                                    className="mt-1 text-xs text-red-600"
                                                >
                                                    {errors.emergencyContact}
                                                </p>
                                            )}
                                        </div>

                                        <div className="flex flex-wrap justify-end gap-2">
                                            <button
                                                type="button"
                                                disabled={disabled}
                                                className="btn-secondary"
                                                onClick={closeEditor}
                                            >
                                                Cancel
                                            </button>

                                            <button
                                                type="submit"
                                                disabled={disabled}
                                                className="btn-primary"
                                            >
                                                {busy ? "Saving..." : "Save changes"}
                                            </button>
                                        </div>
                                    </form>
                                )}
                            </details>

                            {/* Patient-specific Feedback */}
                            {patientFeedback && (
                                <p
                                    role={patientFeedback.error ? "alert" : "status"}
                                    className={`mt-4 rounded-lg p-3 text-sm ${
                                        patientFeedback.error
                                            ? "bg-red-50 text-red-700"
                                            : "bg-emerald-50 text-emerald-800"
                                    }`}
                                >
                                    {patientFeedback.message}
                                </p>
                            )}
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
                            href={pageHref(page - 1)}
                            className="btn-secondary"
                        >
                            Previous
                        </Link>
                    )}

                    {page < totalPages && (
                        <Link
                            href={pageHref(page + 1)}
                            className="btn-secondary"
                        >
                            Next
                        </Link>
                    )}
                </div>
            </div>
        </section>
    );
}