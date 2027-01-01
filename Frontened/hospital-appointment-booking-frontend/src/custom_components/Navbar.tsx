"use client";

import axios from "axios";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import DashboardNotifications from "@/custom_components/DashboardNotifications";
import DashboardHeader from "@/custom_components/DashboardHeader";
import ProfileMenu from "@/custom_components/ProfileMenu";
import ThemeToggle from "@/custom_components/ThemeToggle";
import type { Account } from "@/types/auth";
import { getMe, logout, getApiError } from "@/services/auth";

const authPages = [
    "/login",
    "/register",
    "/verify-email",
    "/forgot-password",
    "/reset-password"
];

export default function Navbar() {
    const pathname = usePathname();

    if (authPages.includes(pathname)) {
        return (
            <div className="absolute right-4 top-4 z-40 sm:right-6">
                <ThemeToggle />
            </div>
        );
    }

    return <NavigationHeader pathname={pathname} />;
}

function NavigationHeader({ pathname }: { pathname: string }) {
    const [account, setAccount] = useState<Account | null>(null);
    const [loading, setLoading] = useState(true);
    const [sessionError, setSessionError] = useState("");
    const [mobileMenuPath, setMobileMenuPath] = useState<string | null>(null);
    const [loggingOut, setLoggingOut] = useState(false);
    const [logoutError, setLogoutError] = useState("");

    const menuOpen = mobileMenuPath === pathname;

    // Load authenticated account
    useEffect(() => {
        let active = true;

        async function loadAccount() {
            try {
                const response = await getMe();

                if (active) {
                    setAccount(response.account);
                    setSessionError("");
                }
            } catch (error) {
                if (!active) return;

                setAccount(null);

                if (
                    axios.isAxiosError(error) &&
                    error.response?.status === 401
                ) {
                    setSessionError("");
                } else {
                    setSessionError("Unable to verify session.");
                }
            } finally {
                if (active) {
                    setLoading(false);
                }
            }
        }

        void loadAccount();

        return () => {
            active = false;
        };
    }, [pathname]);

    const role = account?.role;

    // Role-based dashboard
    const dashboard =
        role === "ADMIN"
            ? "/admin/dashboard"
            : role === "DOCTOR"
                ? "/doctor/dashboard"
                : role === "PATIENT"
                    ? "/patient/dashboard"
                    : "/account";

    // Role-based navigation
    const navLinks =
        role === "ADMIN"
            ? [
                { name: "Home", href: "/" },
                { name: "Users", href: "/admin/users" },
                { name: "Doctors", href: "/admin/doctors" },
                { name: "Patients", href: "/admin/patients" },
                { name: "Appointments", href: "/admin/appointments" }
            ]
            : role === "DOCTOR"
                ? [
                    { name: "Home", href: "/" },
                    { name: "Appointments", href: "/doctor/appointments" },
                    { name: "Availability", href: "/doctor/availability" },
                    { name: "About", href: "/about" }
                ]
                : [
                    { name: "Home", href: "/" },
                    { name: "Find Doctors", href: "/doctors" },
                    ...(role === "PATIENT"
                        ? [
                            {
                                name: "Appointments",
                                href: "/patient/appointments"
                            }
                        ]
                        : []),
                    { name: "About", href: "/about" }
                ];

    // Active navigation
    function isActive(href: string) {
        return href === "/"
            ? pathname === "/"
            : pathname === href || pathname.startsWith(href + "/");
    }

    // Close mobile menu
    function closeMenu() {
        setMobileMenuPath(null);
    }

    // Logout
    async function handleLogout() {
        if (loggingOut) return;

        setLoggingOut(true);
        setLogoutError("");

        try {
            await logout();
            window.location.replace("/login");
        } catch (error) {
            setLogoutError(getApiError(error));
            setLoggingOut(false);
        }
    }

    // Guest navigation
    function guestLinks() {
        if (loading) {
            return (
                <span className="text-xs text-muted">
                    Loading...
                </span>
            );
        }

        if (sessionError) {
            return (
                <>
                    <button
                        type="button"
                        className="btn-secondary"
                        onClick={() => window.location.reload()}
                    >
                        Retry
                    </button>

                    <button
                        type="button"
                        disabled={loggingOut}
                        className="btn-primary"
                        onClick={handleLogout}
                    >
                        {loggingOut ? "Logging out..." : "Logout"}
                    </button>
                </>
            );
        }

        return (
            <>
                <Link
                    href="/login"
                    className="btn-secondary"
                    onClick={closeMenu}
                >
                    Login
                </Link>

                <Link
                    href="/register"
                    className="btn-primary"
                    onClick={closeMenu}
                >
                    Register
                </Link>
            </>
        );
    }

    return (
        <>
            {/* Sticky Header */}
            <header className="sticky top-0 z-40 w-full shrink-0
                border-b border-line bg-page/95 backdrop-blur-md">

                <div className="mx-auto max-w-[1440px]
                    px-4 py-4 sm:px-8 lg:px-[60px]">

                    <nav
                        aria-label="Main navigation"
                        className="flex items-center justify-between gap-2
                            xl:grid xl:grid-cols-[auto_1fr_auto] xl:gap-5"
                    >
                        {/* MediSlot Logo */}
                        <Link
                            href="/"
                            onClick={closeMenu}
                            className="flex shrink-0 items-center gap-2"
                        >
                            <span className="text-2xl font-bold text-accent">
                                ✚
                            </span>

                            <span className="text-lg font-bold text-heading sm:text-xl">
                                MediSlot
                            </span>
                        </Link>

                        {/* Desktop Navigation */}
                        <div className="hidden flex-wrap items-center
                            justify-center gap-5 xl:flex">

                            {navLinks.map(link => (
                                <Link
                                    key={link.href}
                                    href={link.href}
                                    aria-current={
                                        isActive(link.href)
                                            ? "page"
                                            : undefined
                                    }
                                    className={`rounded-lg px-2 py-2 text-sm
                                        transition hover:text-brand ${
                                            isActive(link.href)
                                                ? "bg-hero font-semibold text-brand"
                                                : "text-ink"
                                        }`}
                                >
                                    {link.name}
                                </Link>
                            ))}
                        </div>

                        {/* Header Actions */}
                        <div className="flex items-center justify-end
                            gap-1.5 sm:gap-3">

                            <ThemeToggle />

                            {/* Authenticated Account */}
                            {!loading && account && !sessionError ? (
                                <>
                                    <DashboardNotifications
                                        key={`notifications:${account.userid}:${pathname}`}
                                    />

                                    <ProfileMenu
                                        key={`profile:${account.userid}:${pathname}`}
                                        account={account}
                                        dashboard={dashboard}
                                        loggingOut={loggingOut}
                                        onLogout={handleLogout}
                                    />
                                </>
                            ) : (
                                <div className="hidden items-center gap-3 xl:flex">
                                    {guestLinks()}
                                </div>
                            )}

                            {/* Mobile Menu Button */}
                            <button
                                type="button"
                                aria-label="Toggle navigation menu"
                                aria-expanded={menuOpen}
                                aria-controls="mobile-menu"
                                onClick={() => setMobileMenuPath(
                                    menuOpen ? null : pathname
                                )}
                                className="flex h-8 w-8 shrink-0
                                    items-center justify-center rounded-lg
                                    text-heading hover:bg-hero xl:hidden"
                            >
                                <svg
                                    width="22"
                                    height="22"
                                    viewBox="0 0 24 24"
                                    fill="none"
                                    stroke="currentColor"
                                    strokeWidth="2"
                                    strokeLinecap="round"
                                    aria-hidden="true"
                                >
                                    {menuOpen ? (
                                        <path d="M6 6l12 12M18 6 6 18" />
                                    ) : (
                                        <path d="M3 6h18M3 12h18M3 18h18" />
                                    )}
                                </svg>
                            </button>
                        </div>
                    </nav>

                    {/* Mobile Navigation */}
                    {menuOpen && (
                        <div
                            id="mobile-menu"
                            className="mt-4 flex max-h-[70dvh]
                                flex-col gap-2 overflow-y-auto rounded-xl
                                border border-line bg-surface p-4 xl:hidden"
                        >
                            {navLinks.map(link => (
                                <Link
                                    key={link.href}
                                    href={link.href}
                                    onClick={closeMenu}
                                    aria-current={
                                        isActive(link.href)
                                            ? "page"
                                            : undefined
                                    }
                                    className={`rounded-lg px-3 py-3 text-sm ${
                                        isActive(link.href)
                                            ? "bg-brand font-semibold text-white"
                                            : "text-heading hover:bg-hero"
                                    }`}
                                >
                                    {link.name}
                                </Link>
                            ))}

                            {!account && (
                                <div className="mt-2 flex flex-col
                                    gap-3 border-t border-line pt-4">
                                    {guestLinks()}
                                </div>
                            )}
                        </div>
                    )}

                    {sessionError && (
                        <p
                            role="alert"
                            className="mt-3 text-xs text-red-700"
                        >
                            {sessionError}
                        </p>
                    )}

                    {logoutError && (
                        <p
                            role="alert"
                            className="mt-3 text-sm text-red-700"
                        >
                            {logoutError}
                        </p>
                    )}
                </div>
            </header>

            {/* Dashboard Breadcrumb */}
            {account ? (
                <DashboardHeader
                    role={account.role}
                    pathname={pathname}
                />
            ) : (
                <div className="h-5" aria-hidden="true" />
            )}
        </>
    );
}