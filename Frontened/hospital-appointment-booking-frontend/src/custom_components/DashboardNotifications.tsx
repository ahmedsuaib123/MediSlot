"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useId, useRef, useState } from "react";
import { getMe } from "@/services/auth";
import type { Role } from "@/types/auth";

type Notice = {
    notificationId: number;
    title: string;
    message: string;
    type: string;
    priority: string;
    isRead: boolean;
    actionUrl: string | null;
    createdAt: string;
};

type Inbox = {
    items: Notice[];
    total: number;
    page: number;
    limit: number;
    unreadCount: number;
};

type Category = [string, string];

const NOTIFICATION_UPDATE_EVENT = "medislot:notifications-updated";

const appointmentCategories: Category[] = [
    ["APPOINTMENT_BOOKED", "Appointment bookings"],
    ["APPOINTMENT_CANCELLED", "Appointment cancellations"],
    ["APPOINTMENT_COMPLETED", "Completed appointments"],
    ["APPOINTMENT_NO_SHOW", "No-show appointments"],
];

const reminderCategories: Category[] = [
    ["APPOINTMENT_REMINDER_24H", "24-hour reminders"],
    ["APPOINTMENT_REMINDER_1H", "1-hour reminders"],
];

const accountCategories: Category[] = [
    ["ACCOUNT_ACTIVATED", "Account activation"],
    ["ACCOUNT_DEACTIVATED", "Account deactivation"],
    ["EMAIL_VERIFIED", "Email verification"],
    ["PASSWORD_CHANGED", "Password changed"],
    ["SECURITY_ALERT", "Security alerts"],
];

const roleCategories: Record<Role, Category[]> = {
    ADMIN: [
        ["", "All categories"],
        ["PATIENT_REGISTERED", "New patient registrations"],
        ["DOCTOR_REGISTERED", "New doctor registrations"],
        ["DOCTOR_APPROVAL_REQUEST", "Doctor approval requests"],
        ["DOCTOR_APPROVED", "Doctor approvals"],
        ...accountCategories,
        ...appointmentCategories,
    ],
    DOCTOR: [
        ["", "All categories"],
        ["DOCTOR_REGISTERED", "My account registration"],
        ["DOCTOR_APPROVED", "My account approval"],
        ...accountCategories,
        ...appointmentCategories,
        ...reminderCategories,
    ],
    PATIENT: [
        ["", "All categories"],
        ["PATIENT_REGISTERED", "My account registration"],
        ...accountCategories,
        ...appointmentCategories,
        ...reminderCategories,
    ],
};

function safeLink(url: string | null) {
    return url &&
        url.startsWith("/") &&
        !url.startsWith("//") &&
        !url.includes("\\") &&
        !/[\u0000-\u001f\s]/.test(url)
        ? url : null;
}

// Resolve Notification Destination
function getNotificationDestination(item: Notice, link: string) {
    const url = new URL(link, window.location.origin);

    if (url.pathname !== "/patient/appointments") {
        return link;
    }

    const filters: Record<string, string> = {
        APPOINTMENT_BOOKED: "upcoming",
        APPOINTMENT_RESCHEDULED: "upcoming",
        APPOINTMENT_REMINDER_24H: "upcoming",
        APPOINTMENT_REMINDER_1H: "upcoming",
        APPOINTMENT_COMPLETED: "past",
        APPOINTMENT_NO_SHOW: "past",
        APPOINTMENT_CANCELLED: "cancelled",
    };

    const filter = filters[item.type];

    if (!filter) return link;

    url.searchParams.set("filter", filter);

    const match = /^Booking #([1-9]\d*)\b/.exec(item.message);

    if (
        match &&
        Number.isSafeInteger(Number(match[1])) &&
        !url.searchParams.has("appointmentId")
    ) {
        url.searchParams.set("appointmentId", match[1]);
    }

    return url.pathname + url.search + url.hash;
}

export default function DashboardNotifications(
    { history = false }: { history?: boolean }
) {
    const router = useRouter();
    const panelId = useId();
    const root = useRef<HTMLDivElement>(null);
    const trigger = useRef<HTMLButtonElement>(null);
    const writeLock = useRef(false);

    const [role, setRole] = useState<Role | null>(null);
    const [roleError, setRoleError] = useState("");
    const [open, setOpen] = useState(false);
    const [filter, setFilter] = useState("all");
    const [category, setCategory] = useState("");
    const [page, setPage] = useState(1);
    const [data, setData] = useState<Inbox | null>(null);
    const [error, setError] = useState("");
    const [saveError, setSaveError] = useState("");
    const [busy, setBusy] = useState(false);
    const [revision, setRevision] = useState(0);

    const limit = history ? 20 : 10;

    const categories: Category[] = role && roleCategories[role]
        ? roleCategories[role]
        : [["", "All categories"]];

    // Synchronize Notification Components
    useEffect(() => {
        function refreshNotifications() {
            setRevision(value => value + 1);
        }

        window.addEventListener(
            NOTIFICATION_UPDATE_EVENT,
            refreshNotifications
        );

        return () => {
            window.removeEventListener(
                NOTIFICATION_UPDATE_EVENT,
                refreshNotifications
            );
        };
    }, []);

    // Load Current User Role
    useEffect(() => {
        if (!history) return;

        let active = true;

        async function loadRole() {
            try {
                const response = await getMe();

                if (active) {
                    setRole(response.account.role);
                    setRoleError("");
                }
            } catch {
                if (active) {
                    setRole(null);
                    setRoleError("Unable to load notification categories.");
                }
            }
        }

        void loadRole();

        return () => {
            active = false;
        };
    }, [history]);

    // Load Notifications
    useEffect(() => {
        if (busy) return;

        const controller = new AbortController();
        let pending = false;

        async function load() {
            if (pending || writeLock.current) return;

            pending = true;

            try {
                const query = new URLSearchParams({
                    page: String(page),
                    limit: String(limit),
                    filter,
                });

                if (category) {
                    query.set("type", category);
                }

                const response = await fetch("/api/notifications?" + query, {
                    cache: "no-store",
                    signal: controller.signal,
                });

                if (!response.ok) throw new Error();

                const result: Inbox = await response.json();

                if (!Array.isArray(result.items)) throw new Error();

                if (!controller.signal.aborted && !writeLock.current) {
                    const lastPage = Math.max(
                        1,
                        Math.ceil(result.total / limit)
                    );

                    if (page > lastPage) {
                        setPage(lastPage);
                        return;
                    }

                    setData(result);
                    setError("");
                }
            } catch {
                if (!controller.signal.aborted) {
                    setError("Unable to load notifications. Please try again.");
                }
            } finally {
                pending = false;
            }
        }

        void load();

        const timer = window.setInterval(load, 30000);

        return () => {
            controller.abort();
            window.clearInterval(timer);
        };
    }, [page, limit, filter, category, busy, revision]);

    // Close Dropdown
    useEffect(() => {
        if (!open || history) return;

        function outside(event: PointerEvent) {
            if (
                event.target instanceof Node &&
                !root.current?.contains(event.target)
            ) {
                setOpen(false);
            }
        }

        function escape(event: KeyboardEvent) {
            if (event.key === "Escape") {
                setOpen(false);
                trigger.current?.focus();
            }
        }

        document.addEventListener("pointerdown", outside);
        document.addEventListener("keydown", escape);

        return () => {
            document.removeEventListener("pointerdown", outside);
            document.removeEventListener("keydown", escape);
        };
    }, [open, history]);

    // Mark Notifications As Read
    async function markAsRead(
        ids: number[],
        all = false
    ): Promise<boolean> {
        if (writeLock.current) return false;

        writeLock.current = true;
        setBusy(true);
        setSaveError("");

        try {
            const response = await fetch(
                "/api/notifications" + (all ? "?action=all" : ""),
                {
                    method: "PATCH",
                    headers: all ? {} : {
                        "Content-Type": "application/json"
                    },
                    body: all ? undefined : JSON.stringify({ ids }),
                    cache: "no-store",
                }
            );

            if (!response.ok) throw new Error();

            const result = await response.json();

            if (
                result.success !== true ||
                !Number.isSafeInteger(result.updated) ||
                result.updated < 0
            ) {
                throw new Error();
            }

            // Update Local Notification State
            setData(previous => {
                if (!previous) return previous;

                const matches = (item: Notice) =>
                    all || ids.includes(item.notificationId);

                const changedCount = previous.items.filter(
                    item => !item.isRead && matches(item)
                ).length;

                const items = previous.items.map(item =>
                    matches(item)
                        ? { ...item, isRead: true }
                        : item
                );

                return {
                    ...previous,
                    items: filter === "unread"
                        ? items.filter(item => !item.isRead)
                        : items,
                    total: filter === "unread"
                        ? all
                            ? 0
                            : Math.max(0, previous.total - changedCount)
                        : previous.total,
                    unreadCount: Math.max(
                        0,
                        previous.unreadCount - result.updated
                    ),
                };
            });

            window.dispatchEvent(
                new Event(NOTIFICATION_UPDATE_EVENT)
            );

            return true;
        } catch {
            setSaveError("Unable to update notifications. Please try again.");
            return false;
        } finally {
            writeLock.current = false;
            setBusy(false);
        }
    }

    // Open Correct Notification Destination
    async function viewDetails(item: Notice, link: string) {
        if (writeLock.current) return;

        if (!item.isRead) {
            const success = await markAsRead([
                item.notificationId
            ]);

            if (!success) return;
        }

        setOpen(false);

        router.push(getNotificationDestination(item, link));
    }

    const unread = data?.unreadCount ?? 0;

    const totalPages = Math.max(
        1,
        Math.ceil((data?.total ?? 0) / limit)
    );

    return (
        <div
            ref={root}
            className={history
                ? "mx-auto max-w-4xl px-5 py-8"
                : "shrink-0 xl:relative"}
        >
            {/* Notification Bell */}
            {!history && (
                <button
                    ref={trigger}
                    type="button"
                    aria-label={`Notifications, ${unread} unread`}
                    aria-expanded={open}
                    aria-controls={open ? panelId : undefined}
                    className="relative flex h-11 w-11 items-center justify-center rounded-full border border-line bg-surface text-brand"
                    onClick={() => {
                        setOpen(value => !value);

                        if (!open) {
                            setRevision(value => value + 1);
                        }
                    }}
                >
                    <svg
                        width="21"
                        height="21"
                        viewBox="0 0 24 24"
                        fill="none"
                        stroke="currentColor"
                        strokeWidth="1.8"
                        aria-hidden="true"
                    >
                        <path d="M18 8a6 6 0 0 0-12 0c0 7-3 7-3 9h18c0-2-3-2-3-9M10 21h4" />
                    </svg>

                    {unread > 0 && (
                        <span className="absolute -right-1 -top-1 rounded-full bg-brand px-1.5 py-0.5 text-xs font-bold text-white">
                            {unread > 99 ? "99+" : unread}
                        </span>
                    )}
                </button>
            )}

            {/* Notification Panel */}
            {(open || history) && (
                <section
                    id={panelId}
                    aria-label="Notifications"
                    aria-busy={busy}
                    className={
                        "overflow-hidden rounded-2xl border border-line bg-white shadow-xl " +
                        (history
                            ? ""
                            : "absolute inset-x-4 top-full z-50 mt-2 sm:left-auto sm:right-8 sm:w-96 xl:right-0")
                    }
                >
                    {/* Header */}
                    <div className="flex items-center justify-between border-b border-line p-4">
                        <div>
                            <h2 className="text-lg font-bold text-heading">
                                Notifications
                            </h2>
                            <p className="text-xs text-muted">
                                {unread} unread
                            </p>
                        </div>

                        <button
                            type="button"
                            disabled={busy || !unread}
                            onClick={() => void markAsRead([], true)}
                            className="text-xs font-semibold text-brand disabled:opacity-50"
                        >
                            Mark all as read
                        </button>
                    </div>

                    {/* Filters */}
                    <div className="flex flex-wrap gap-2 p-4">
                        {["all", "unread"].map(value => (
                            <button
                                key={value}
                                type="button"
                                disabled={busy}
                                aria-pressed={filter === value}
                                onClick={() => {
                                    setFilter(value);
                                    setPage(1);
                                }}
                                className={`rounded-full px-3 py-2 text-xs font-semibold ${
                                    filter === value
                                        ? "bg-brand text-white"
                                        : "bg-surface text-muted"
                                }`}
                            >
                                {value === "all" ? "All" : "Unread"}
                            </button>
                        ))}

                        {history && (
                            <select
                                aria-label="Notification category"
                                value={category}
                                disabled={!role || busy}
                                onChange={event => {
                                    setCategory(event.target.value);
                                    setPage(1);
                                }}
                                className="rounded-lg border border-line px-2 py-1 text-xs disabled:opacity-50"
                            >
                                {categories.map(([value, label]) => (
                                    <option key={value} value={value}>
                                        {label}
                                    </option>
                                ))}
                            </select>
                        )}
                    </div>

                    {/* Error and Loading States */}
                    {roleError && (
                        <p role="alert" className="px-4 text-sm text-red-700">
                            {roleError}
                        </p>
                    )}

                    {error && (
                        <p role="alert" className="p-4 text-sm text-red-700">
                            {error}
                        </p>
                    )}

                    {saveError && (
                        <p role="alert" className="px-4 text-sm text-red-700">
                            {saveError}
                        </p>
                    )}

                    {!data && !error && (
                        <p className="p-6 text-center text-muted">
                            Loading...
                        </p>
                    )}

                    {data && !data.items.length && !error && (
                        <p className="p-8 text-center text-sm text-muted">
                            No notifications found.
                        </p>
                    )}

                    {/* Notification List */}
                    <ul className={`divide-y divide-line ${
                        history ? "" : "max-h-[45vh] overflow-y-auto"
                    }`}>
                        {data?.items.map(item => {
                            const link = safeLink(item.actionUrl);

                            return (
                                <li
                                    key={item.notificationId}
                                    className={`p-4 ${
                                        item.isRead ? "bg-white" : "bg-hero/70"
                                    }`}
                                >
                                    <div className="flex items-start justify-between gap-2">
                                        <p className="text-sm font-bold text-heading">
                                            {item.title}
                                        </p>

                                        <span className="rounded-lg bg-surface px-2 py-1 text-[10px] text-brand">
                                            {item.priority.replaceAll("_", " ")}
                                        </span>
                                    </div>

                                    <p className="mt-1 text-sm text-muted">
                                        {item.message}
                                    </p>

                                    <p className="mt-2 text-xs text-muted">
                                        {new Date(item.createdAt).toLocaleString(
                                            "en-GB",
                                            { timeZone: "Asia/Dhaka" }
                                        )}
                                    </p>

                                    <div className="mt-2 flex flex-wrap gap-4">
                                        {!item.isRead && (
                                            <button
                                                type="button"
                                                disabled={busy}
                                                onClick={() => void markAsRead(
                                                    [item.notificationId]
                                                )}
                                                className="text-xs font-semibold text-brand hover:underline disabled:opacity-50"
                                            >
                                                Mark as read
                                            </button>
                                        )}

                                        {link && (
                                            <button
                                                type="button"
                                                disabled={busy}
                                                onClick={() => void viewDetails(item, link)}
                                                className="text-xs font-semibold text-brand hover:underline disabled:opacity-50"
                                            >
                                                View details →
                                            </button>
                                        )}
                                    </div>
                                </li>
                            );
                        })}
                    </ul>

                    {/* Footer and Pagination */}
                    <div className="flex items-center justify-between border-t border-line p-4 text-xs text-brand">
                        {history ? (
                            <>
                                <button
                                    type="button"
                                    disabled={page <= 1 || busy}
                                    onClick={() => setPage(value => value - 1)}
                                    className="disabled:opacity-40"
                                >
                                    Previous
                                </button>

                                <span>
                                    Page {page} of {totalPages}
                                </span>

                                <button
                                    type="button"
                                    disabled={page >= totalPages || busy}
                                    onClick={() => setPage(value => value + 1)}
                                    className="disabled:opacity-40"
                                >
                                    Next
                                </button>
                            </>
                        ) : (
                            <Link
                                href="/notifications"
                                onClick={() => setOpen(false)}
                            >
                                View all notifications →
                            </Link>
                        )}
                    </div>
                </section>
            )}
        </div>
    );
}