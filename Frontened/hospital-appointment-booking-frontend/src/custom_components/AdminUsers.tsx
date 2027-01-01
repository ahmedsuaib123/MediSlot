"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState, useTransition, type FormEvent } from "react";
import type { Account, Role } from "@/types/auth";
import ConfirmDialog from "@/custom_components/ConfirmDialog";
import FormInput from "@/custom_components/FormInput";
import { adminUserUpdateSchema } from "@/validations/admin-user.schema";

export type AdminUser = Account & {
    contact: string;
    age: number | null;
    gender: string | null;
    bloodgroup: string | null;
    deactivatedAt?: string | null;
    created_at?: string;
    updated_at?: string;
};

type Props = {
    items: AdminUser[];
    view: "users" | "doctors" | "patients";
    role: Role | "";
    q: string;
    page: number;
    total: number;
    totalPages: number;
    currentUserId: number;
};

type Action = "activate" | "deactivate" | "delete";

type Confirmation = {
    user: AdminUser;
    action: Action;
};

const DELETION_WAIT_MS = 30 * 24 * 60 * 60 * 1000;

// Calculate Deletion Eligibility
function getDeletionTime(user: AdminUser): number | null {
    if (user.isActive || !user.deactivatedAt) return null;

    const timestamp = Date.parse(user.deactivatedAt);

    return Number.isFinite(timestamp)
        ? timestamp + DELETION_WAIT_MS
        : null;
}

// Check Anonymized Account
function isAnonymized(user: AdminUser) {
    return (
        !user.isActive &&
        !user.isEmailVerified &&
        user.email === `deleted-user-${user.userid}@anonymized.invalid`
    );
}

// Format Date
function formatDate(value: number) {
    return new Intl.DateTimeFormat("en-GB", {
        day: "numeric",
        month: "short",
        year: "numeric",
        hour: "numeric",
        minute: "2-digit",
        timeZone: "Asia/Dhaka"
    }).format(value);
}

function formatOptionalDate(value?: string | null) {
    if (!value) return null;

    const timestamp = Date.parse(value);

    return Number.isFinite(timestamp)
        ? formatDate(timestamp)
        : null;
}

// User Details
function UserDetails({
    user,
    disabled,
    protectedAccount,
    onSaveContact
}: {
    user: AdminUser;
    disabled: boolean;
    protectedAccount: boolean;
    onSaveContact: (userId: number, contact: string) => Promise<string>;
}) {
    const [open, setOpen] = useState(false);
    const [details, setDetails] = useState<AdminUser | null>(null);
    const [loading, setLoading] = useState(false);
    const [loadError, setLoadError] = useState("");
    const [reload, setReload] = useState(0);
    const [editing, setEditing] = useState(false);
    const [contact, setContact] = useState(user.contact);
    const [contactError, setContactError] = useState("");
    const [saving, setSaving] = useState(false);

    const [feedback, setFeedback] = useState<{
        error: boolean;
        message: string;
    } | null>(null);

    const saveLock = useRef(false);

    // Load User Details on Demand
    useEffect(() => {
        if (!open) return;

        const controller = new AbortController();

        async function loadDetails() {
            setLoading(true);
            setLoadError("");
            setDetails(null);
            setEditing(false);

            try {
                const response = await fetch(`/api/admin/users/${user.userid}`, {
                    cache: "no-store",
                    signal: controller.signal
                });

                const result = await response.json();

                if (!response.ok) {
                    throw new Error(result.message || "Unable to load user details.");
                }

                if (result.userid !== user.userid) {
                    throw new Error("Invalid user details response.");
                }

                if (!controller.signal.aborted) {
                    setDetails(result);
                    setContact(result.contact ?? "");
                }
            } catch (error) {
                if (!controller.signal.aborted) {
                    setLoadError(
                        error instanceof Error
                            ? error.message
                            : "Unable to load user details."
                    );
                }
            } finally {
                if (!controller.signal.aborted) {
                    setLoading(false);
                }
            }
        }

        void loadDetails();

        return () => controller.abort();
    }, [
        open,
        user.userid,
        user.contact,
        user.email,
        user.role,
        user.isActive,
        user.isEmailVerified,
        user.deactivatedAt,
        reload
    ]);

    const current = details ?? user;
    const anonymized = isAnonymized(current) || isAnonymized(user);
    const eligibleAt = getDeletionTime(current);
    const createdAt = formatOptionalDate(current.created_at);
    const updatedAt = formatOptionalDate(current.updated_at);
    const deactivatedAt = formatOptionalDate(current.deactivatedAt);

    const canEdit =
        details !== null &&
        !protectedAccount &&
        user.role !== "ADMIN" &&
        current.role !== "ADMIN" &&
        !anonymized &&
        !loading;

    // Open Contact Editor
    function startEditing() {
        if (!canEdit || disabled || saving) return;

        setContact(current.contact ?? "");
        setContactError("");
        setFeedback(null);
        setEditing(true);
    }

    // Cancel Editing
    function cancelEditing() {
        if (saving) return;

        setEditing(false);
        setContactError("");
        setFeedback(null);
        setContact(current.contact ?? "");
    }

    // Save Contact Number
    async function saveContact(event: FormEvent<HTMLFormElement>) {
        event.preventDefault();

        if (!canEdit || disabled || saveLock.current || !details) {
            return;
        }

        setContactError("");
        setFeedback(null);

        const validation = adminUserUpdateSchema.safeParse({ contact });

        if (!validation.success) {
            setContactError(validation.error.issues[0].message);
            return;
        }

        saveLock.current = true;
        setSaving(true);

        try {
            const message = await onSaveContact(
                user.userid,
                validation.data.contact
            );

            setContact(validation.data.contact);

            setDetails(previous => previous
                ? {
                    ...previous,
                    contact: validation.data.contact
                }
                : previous
            );

            setEditing(false);
            setFeedback({ error: false, message });
        } catch (error) {
            setFeedback({
                error: true,
                message: error instanceof Error
                    ? error.message
                    : "Unable to update contact number."
            });
        } finally {
            saveLock.current = false;
            setSaving(false);
        }
    }

    return (
        <details
            className="mt-2 text-xs"
            onToggle={event => setOpen(event.currentTarget.open)}
        >
            <summary className="cursor-pointer font-semibold text-brand">
                View details
            </summary>

            {open && (
                <div className="mt-3 space-y-2 text-muted">
                    {loading || (!details && !loadError) ? (
                        <p role="status">Loading user details...</p>
                    ) : loadError ? (
                        <div className="rounded-lg border border-red-200 p-3">
                            <p role="alert" className="text-red-600">
                                {loadError}
                            </p>
                            <button
                                type="button"
                                disabled={disabled}
                                onClick={() => setReload(previous => previous + 1)}
                                className="mt-2 font-semibold text-brand"
                            >
                                Try again
                            </button>
                        </div>
                    ) : null}

                    <p>Phone: {current.contact || "—"}</p>
                    <p>Age: {current.age ?? "—"}</p>
                    <p>Gender: {current.gender || "—"}</p>
                    <p>Blood group: {current.bloodgroup || "—"}</p>
                    <p>
                        Email: {current.isEmailVerified
                            ? "Verified"
                            : "Not verified"}
                    </p>

                    {createdAt && <p>Registered: {createdAt}</p>}
                    {updatedAt && <p>Last updated: {updatedAt}</p>}

                    {!current.isActive && deactivatedAt && (
                        <p>Deactivated: {deactivatedAt}</p>
                    )}

                    {!current.isActive && !anonymized && eligibleAt !== null && (
                        <p>Deletion eligible: {formatDate(eligibleAt)}</p>
                    )}

                    {canEdit && !editing && (
                        <button
                            type="button"
                            disabled={disabled || saving}
                            onClick={startEditing}
                            className="mt-2 rounded-lg border border-line px-3 py-2 font-semibold text-brand disabled:opacity-50"
                        >
                            Edit contact
                        </button>
                    )}

                    {canEdit && editing && (
                        <form
                            method="post"
                            noValidate
                            onSubmit={saveContact}
                            className="mt-3 w-full max-w-[300px] space-y-3 rounded-lg border border-line bg-page p-4"
                        >
                            <FormInput
                                id={`user-contact-${user.userid}`}
                                label="Contact Number"
                                type="tel"
                                value={contact}
                                maxLength={20}
                                disabled={disabled || saving}
                                error={contactError}
                                onChange={event => {
                                    setContact(event.target.value);
                                    setContactError("");
                                }}
                            />

                            <div className="flex flex-wrap gap-2">
                                <button
                                    type="submit"
                                    disabled={disabled || saving}
                                    className="btn-primary"
                                >
                                    {saving ? "Saving..." : "Save"}
                                </button>
                                <button
                                    type="button"
                                    disabled={disabled || saving}
                                    onClick={cancelEditing}
                                    className="btn-secondary"
                                >
                                    Cancel
                                </button>
                            </div>
                        </form>
                    )}

                    {feedback && (
                        <p
                            role={feedback.error ? "alert" : "status"}
                            className={`rounded-lg p-2 text-xs ${
                                feedback.error
                                    ? "bg-red-50 text-red-700"
                                    : "bg-emerald-50 text-emerald-800"
                            }`}
                        >
                            {feedback.message}
                        </p>
                    )}
                </div>
            )}
        </details>
    );
}

// Admin Users
export default function AdminUsers({
    items,
    view,
    role,
    q,
    page,
    total,
    totalPages,
    currentUserId
}: Props) {
    const router = useRouter();
    const requestLock = useRef(false);
    const [busy, setBusy] = useState<number | null>(null);
    const [pending, startTransition] = useTransition();
    const [confirmation, setConfirmation] = useState<Confirmation | null>(null);
    const [now, setNow] = useState<number | null>(null);

    const [feedback, setFeedback] = useState<{
        error: boolean;
        message: string;
    } | null>(null);

    const base = `/admin/${view}`;
    const disabled = busy !== null || pending;

    // Update Deletion Eligibility
    useEffect(() => {
        const first = window.setTimeout(() => {
            setNow(Date.now());
        }, 0);

        const timer = window.setInterval(() => {
            setNow(Date.now());
        }, 60000);

        return () => {
            window.clearTimeout(first);
            window.clearInterval(timer);
        };
    }, []);

    // Pagination
    function pageHref(n: number) {
        const params = new URLSearchParams({
            page: String(n)
        });

        if (q) params.set("q", q);

        if (view === "users" && role) {
            params.set("role", role);
        }

        return `${base}?${params}`;
    }

    // Check Deletion Permission
    function canDelete(user: AdminUser) {
        const eligibleAt = getDeletionTime(user);

        return (
            user.userid !== currentUserId &&
            user.role !== "ADMIN" &&
            !isAnonymized(user) &&
            !user.isActive &&
            now !== null &&
            eligibleAt !== null &&
            now >= eligibleAt
        );
    }

    // Validate Account Action
    function canRequestAction(user: AdminUser, action: Action) {
        if (
            disabled ||
            user.userid === currentUserId ||
            user.role === "ADMIN" ||
            isAnonymized(user)
        ) return false;

        if (action === "delete") {
            return canDelete(user);
        }

        if (action === "activate") {
            return !user.isActive && user.isEmailVerified;
        }

        return user.isActive;
    }

    // Request Confirmation
    function requestAction(user: AdminUser, action: Action) {
        if (!canRequestAction(user, action)) return;

        setFeedback(null);
        setConfirmation({ user, action });
    }

    // Update Contact Number
    async function updateUserContact(userId: number, contact: string) {
        const user = items.find(item => item.userid === userId);

        if (!user) {
            throw new Error("User not found.");
        }

        if (user.role === "ADMIN" || userId === currentUserId) {
            throw new Error("Administrator profile cannot be modified.");
        }

        if (isAnonymized(user)) {
            throw new Error("Anonymized accounts cannot be edited.");
        }

        if (requestLock.current || disabled || confirmation) {
            throw new Error("Another account operation is in progress.");
        }

        requestLock.current = true;
        setBusy(userId);
        setFeedback(null);

        try {
            const response = await fetch(`/api/admin/users/${userId}`, {
                method: "PATCH",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ contact })
            });

            const result = await response.json().catch(() => null);

            if (!response.ok || !result) {
                throw new Error(
                    result?.message || "Unable to update contact number."
                );
            }

            startTransition(() => {
                router.refresh();
            });

            return typeof result.message === "string"
                ? result.message
                : "Contact number updated successfully.";
        } finally {
            requestLock.current = false;
            setBusy(null);
        }
    }

    // Update or Delete Account
    async function changeStatus(user: AdminUser, action: Action) {
        if (
            requestLock.current ||
            !canRequestAction(user, action)
        ) return;

        requestLock.current = true;
        setBusy(user.userid);
        setFeedback(null);

        try {
            const response = await fetch("/api/admin/users", {
                method: action === "delete" ? "DELETE" : "PATCH",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({
                    id: user.userid,
                    action
                })
            });

            const result = await response.json();

            if (!response.ok) {
                throw new Error(
                    result.message || "Account operation failed."
                );
            }

            setFeedback({
                error: false,
                message: result.message
            });

            startTransition(() => {
                router.refresh();
            });
        } catch (error) {
            setFeedback({
                error: true,
                message: error instanceof Error
                    ? error.message
                    : "Unable to update the account."
            });

            startTransition(() => {
                router.refresh();
            });
        } finally {
            requestLock.current = false;
            setBusy(null);
            setConfirmation(null);
        }
    }

    // Confirmation Modal Content
    const confirmationTitle =
        confirmation?.action === "delete"
            ? "Delete account?"
            : confirmation?.action === "deactivate"
                ? "Deactivate account?"
                : "Activate account?";

    const confirmationDescription = confirmation
        ? confirmation.action === "delete"
            ? `Are you sure you want to permanently delete ${confirmation.user.fullname}'s account? If historical records exist, the account will be anonymized instead to preserve those records.`
            : confirmation.action === "deactivate"
                ? `Are you sure you want to deactivate ${confirmation.user.fullname}'s account? They will lose access. Accounts left inactive for 30 days may be permanently deleted or anonymized.`
                : `Are you sure you want to activate ${confirmation.user.fullname}'s account?`
        : "";

    const confirmationLabel =
        confirmation?.action === "delete"
            ? "Confirm deletion"
            : confirmation?.action === "deactivate"
                ? "Deactivate account"
                : "Activate account";

    return (
        <section className="rounded-2xl border border-line bg-surface p-5 sm:p-6">

            {/* Search and Filter */}
            <form
                action={base}
                method="get"
                className="flex flex-wrap items-end gap-3"
            >
                <label className="min-w-[200px] flex-1 text-sm font-semibold text-heading">
                    Search accounts
                    <input
                        name="q"
                        defaultValue={q}
                        maxLength={100}
                        placeholder="Name, email, phone or user ID"
                        className="mt-2 w-full rounded-lg border border-line bg-page px-4 py-3 font-normal"
                    />
                </label>

                {view === "users" && (
                    <label className="text-sm font-semibold text-heading">
                        Role
                        <select
                            name="role"
                            defaultValue={role}
                            className="mt-2 block rounded-lg border border-line bg-page px-4 py-3 font-normal"
                        >
                            <option value="">All roles</option>
                            <option value="ADMIN">Admin</option>
                            <option value="DOCTOR">Doctor</option>
                            <option value="PATIENT">Patient</option>
                        </select>
                    </label>
                )}

                <button type="submit" className="btn-primary">
                    Search
                </button>
                <Link href={base} className="btn-secondary">
                    Clear
                </Link>
            </form>

            <p className="my-5 text-sm text-muted">
                {total} matching accounts
            </p>

            {/* Action Feedback */}
            {feedback && (
                <p
                    role={feedback.error ? "alert" : "status"}
                    className={`mb-4 rounded-lg p-3 text-sm ${
                        feedback.error
                            ? "bg-red-50 text-red-700"
                            : "bg-emerald-50 text-emerald-800"
                    }`}
                >
                    {feedback.message}
                </p>
            )}

            {/* Users Table */}
            {items.length === 0 ? (
                <p className="py-6 text-muted">
                    No accounts found.
                </p>
            ) : (
                <div className="overflow-x-auto">
                    <table className="w-full min-w-[760px] text-left text-sm">
                        <thead className="border-y border-line text-xs text-muted">
                            <tr>
                                <th className="py-3">USER</th>
                                <th>ROLE</th>
                                <th>STATUS</th>
                                <th>ACTIONS</th>
                            </tr>
                        </thead>

                        <tbody>
                            {items.map(user => {
                                const active = user.isActive;
                                const anonymized = isAnonymized(user);

                                const protectedAccount =
                                    user.role === "ADMIN" ||
                                    user.userid === currentUserId;

                                const eligibleAt = getDeletionTime(user);
                                const deleteAllowed = canDelete(user);

                                return (
                                    <tr
                                        key={user.userid}
                                        className="border-b border-line align-top last:border-0"
                                    >
                                        {/* User Information */}
                                        <td className="py-4 pr-4">
                                            <p className="font-semibold text-heading">
                                                {user.fullname}
                                            </p>
                                            <p className="mt-1 break-all text-xs text-muted">
                                                {user.email} · #{user.userid}
                                            </p>
                                            <UserDetails
                                                user={user}
                                                disabled={disabled}
                                                protectedAccount={protectedAccount}
                                                onSaveContact={updateUserContact}
                                            />
                                        </td>

                                        {/* Role */}
                                        <td className="py-4 pr-3">
                                            {user.role}
                                        </td>

                                        {/* Status */}
                                        <td className="py-4 pr-4">
                                            <span
                                                className={`rounded-full px-3 py-1 text-xs font-semibold ${
                                                    anonymized
                                                        ? "bg-slate-100 text-slate-700"
                                                        : active
                                                            ? "bg-emerald-50 text-emerald-800"
                                                            : "bg-red-50 text-red-700"
                                                }`}
                                            >
                                                {anonymized
                                                    ? "Anonymized"
                                                    : active
                                                        ? "Active"
                                                        : "Inactive"}
                                            </span>
                                        </td>

                                        {/* Actions */}
                                        <td className="py-4">
                                            {protectedAccount ? (
                                                <span className="text-xs text-muted">
                                                    Protected
                                                </span>
                                            ) : anonymized ? (
                                                <span className="text-xs text-muted">
                                                    Historical records preserved
                                                </span>
                                            ) : (
                                                <div className="space-y-2">
                                                    <div className="flex flex-wrap gap-2">
                                                        <button
                                                            type="button"
                                                            disabled={
                                                                disabled ||
                                                                (!active && !user.isEmailVerified)
                                                            }
                                                            title={
                                                                !active && !user.isEmailVerified
                                                                    ? "Email verification required"
                                                                    : undefined
                                                            }
                                                            onClick={() => requestAction(
                                                                user,
                                                                active ? "deactivate" : "activate"
                                                            )}
                                                            className={`rounded-lg border px-3 py-2 font-semibold transition disabled:cursor-not-allowed disabled:opacity-50 ${
                                                                active
                                                                    ? "border-red-200 text-red-700 hover:bg-red-50"
                                                                    : "border-emerald-200 text-emerald-800 hover:bg-emerald-50"
                                                            }`}
                                                        >
                                                            {busy === user.userid
                                                                ? "Updating..."
                                                                : active
                                                                    ? "Deactivate"
                                                                    : "Activate"}
                                                        </button>

                                                        {!active && (
                                                            <button
                                                                type="button"
                                                                disabled={disabled || !deleteAllowed}
                                                                title={
                                                                    deleteAllowed
                                                                        ? "Delete or anonymize account"
                                                                        : "Account must remain inactive for 30 days"
                                                                }
                                                                onClick={() => requestAction(user, "delete")}
                                                                className="rounded-lg border border-red-200 px-3 py-2 font-semibold text-red-700 transition hover:bg-red-50 disabled:cursor-not-allowed disabled:opacity-50"
                                                            >
                                                                Delete account
                                                            </button>
                                                        )}
                                                    </div>

                                                    {!active && !deleteAllowed && (
                                                        <p className="max-w-[240px] text-xs text-muted">
                                                            {eligibleAt !== null
                                                                ? `Deletion available after ${formatDate(eligibleAt)}.`
                                                                : "Account must remain inactive for 30 days before deletion."}
                                                        </p>
                                                    )}
                                                </div>
                                            )}
                                        </td>
                                    </tr>
                                );
                            })}
                        </tbody>
                    </table>
                </div>
            )}

            {/* Pagination */}
            <div className="mt-5 flex flex-wrap items-center justify-between gap-3 border-t border-line pt-4">
                <span className="text-sm text-muted">
                    Page {page} of {Math.max(1, totalPages)}
                </span>

                <div className="flex gap-2">
                    {page > 1 && (
                        <Link href={pageHref(page - 1)} className="btn-secondary">
                            Previous
                        </Link>
                    )}
                    {page < totalPages && (
                        <Link href={pageHref(page + 1)} className="btn-secondary">
                            Next
                        </Link>
                    )}
                </div>
            </div>

            {/* Confirmation Dialog */}
            <ConfirmDialog
                open={confirmation !== null}
                title={confirmationTitle}
                description={confirmationDescription}
                confirmLabel={confirmationLabel}
                cancelLabel="Cancel"
                loadingLabel={
                    confirmation?.action === "delete"
                        ? "Processing..."
                        : "Updating..."
                }
                loading={busy !== null}
                onClose={() => {
                    if (!requestLock.current) {
                        setConfirmation(null);
                    }
                }}
                onConfirm={() => {
                    if (confirmation) {
                        void changeStatus(
                            confirmation.user,
                            confirmation.action
                        );
                    }
                }}
            />
        </section>
    );
}