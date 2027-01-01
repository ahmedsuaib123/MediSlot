"use client";

import Image from "next/image";
import Link from "next/link";
import { useEffect, useId, useRef, useState } from "react";
import type { Account, Role } from "@/types/auth";

type ProfileMenuProps = {
    account: Account;
    dashboard: string;
    loggingOut: boolean;
    onLogout: () => Promise<void>;
};

const roleLabels: Record<Role, string> = {
    ADMIN: "Administrator",
    DOCTOR: "Doctor",
    PATIENT: "Patient"
};

export default function ProfileMenu({
    account,
    dashboard,
    loggingOut,
    onLogout
}: ProfileMenuProps) {
    const [open, setOpen] = useState(false);
    const [failedPicture, setFailedPicture] = useState<string | null>(null);

    const menuRef = useRef<HTMLDivElement>(null);
    const buttonRef = useRef<HTMLButtonElement>(null);
    const menuId = useId();

    const initials = account.fullname
        .trim()
        .split(/\s+/)
        .map(word => word.charAt(0))
        .join("")
        .slice(0, 2)
        .toUpperCase();

    const showPicture =
        Boolean(account.profilePicture) &&
        failedPicture !== account.profilePicture;

    // Close dropdown outside click or Escape
    useEffect(() => {
        if (!open) return;

        function handleOutsideClick(event: PointerEvent) {
            if (
                menuRef.current &&
                !menuRef.current.contains(event.target as Node)
            ) {
                setOpen(false);
            }
        }

        function handleEscape(event: KeyboardEvent) {
            if (event.key === "Escape") {
                setOpen(false);
                buttonRef.current?.focus();
            }
        }

        document.addEventListener("pointerdown", handleOutsideClick);
        document.addEventListener("keydown", handleEscape);

        return () => {
            document.removeEventListener("pointerdown", handleOutsideClick);
            document.removeEventListener("keydown", handleEscape);
        };
    }, [open]);

    const menuLinkClass =
        "block rounded-lg px-4 py-3 text-sm text-heading hover:bg-hero";

    return (
        <div
            ref={menuRef}
            className="shrink-0 md:relative"
            onBlur={event => {
                if (!event.currentTarget.contains(event.relatedTarget)) {
                    setOpen(false);
                }
            }}
        >
            {/* Profile Button */}
            <button
                ref={buttonRef}
                type="button"
                aria-label="Open account menu"
                aria-expanded={open}
                aria-controls={open ? menuId : undefined}
                onClick={() => setOpen(value => !value)}
                className="flex items-center gap-3 rounded-xl
                    border border-line bg-surface p-1.5
                    hover:border-brand xl:pr-3"
            >
                {/* Profile Picture */}
                <div className="flex h-8 w-8 shrink-0 items-center
                    justify-center overflow-hidden rounded-full
                    bg-brand text-xs font-bold text-white">

                    {showPicture ? (
                        <Image
                            src="/api/profile/picture"
                            alt={`${account.fullname}'s profile picture`}
                            width={32}
                            height={32}
                            unoptimized
                            className="h-full w-full object-cover"
                            onError={() => setFailedPicture(
                                account.profilePicture ?? null
                            )}
                        />
                    ) : (
                        initials || "U"
                    )}
                </div>

                {/* Account Name & Role */}
                <div className="hidden min-w-0 text-left xl:block">
                    <p className="max-w-[140px] truncate text-sm
                        font-semibold text-heading">
                        {account.fullname}
                    </p>

                    <p className="text-xs text-muted">
                        {roleLabels[account.role]}
                    </p>
                </div>

                {/* Dropdown Arrow */}
                <svg
                    width="16"
                    height="16"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="2"
                    aria-hidden="true"
                    className={`hidden text-muted transition-transform
                        xl:block ${open ? "rotate-180" : ""}`}
                >
                    <path d="m6 9 6 6 6-6" />
                </svg>
            </button>

            {/* Profile Dropdown */}
            {open && (
                <div
                    id={menuId}
                    className="absolute inset-x-4 top-full z-50 mt-3
                        overflow-hidden rounded-2xl border border-line
                        bg-surface shadow-xl sm:left-auto
                        sm:right-4 sm:w-72 md:right-0"
                >
                    <div className="border-b border-line p-4">
                        <p className="break-words font-bold text-heading">
                            {account.fullname}
                        </p>

                        <p className="mt-1 break-all text-xs text-muted">
                            {account.email}
                        </p>

                        <span className="mt-3 inline-block rounded-full
                            bg-hero px-3 py-1 text-xs font-semibold text-brand">
                            {roleLabels[account.role]}
                        </span>
                    </div>

                    <div className="space-y-1 p-2">
                        <Link
                            href={dashboard}
                            className={menuLinkClass}
                            onClick={() => setOpen(false)}
                        >
                            Dashboard
                        </Link>

                        <Link
                            href={account.role === "ADMIN"
                                ? "/account"
                                : "/profile"}
                            className={menuLinkClass}
                            onClick={() => setOpen(false)}
                        >
                            {account.role === "ADMIN"
                                ? "My Account"
                                : "My Profile"}
                        </Link>

                        <Link
                            href="/notifications"
                            className={menuLinkClass}
                            onClick={() => setOpen(false)}
                        >
                            Notifications
                        </Link>
                    </div>

                    <div className="border-t border-line p-2">
                        <button
                            type="button"
                            disabled={loggingOut}
                            onClick={() => void onLogout()}
                            className="w-full rounded-lg px-4 py-3
                                text-left text-sm font-semibold
                                text-red-700 hover:bg-red-50"
                        >
                            {loggingOut ? "Logging out..." : "Logout"}
                        </button>
                    </div>
                </div>
            )}
        </div>
    );
}