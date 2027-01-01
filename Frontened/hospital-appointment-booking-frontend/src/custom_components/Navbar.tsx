"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState } from "react";

export default function Navbar() {

    const pathname = usePathname();

    const [menuOpen, setMenuOpen] = useState<boolean>(false);

    const navLinks = [
        { name: "Home", href: "/" },
        { name: "Find Doctors", href: "/doctors" },
        { name: "About", href: "/about" }
    ];

    function isActive(href: string) {
        return href === "/"
            ? pathname === "/"
            : pathname === href ||
              pathname.startsWith(href + "/");
    }

    const authPages = [
        "/login",
        "/register",
        "/verify-email",
        "/forgot-password",
        "/reset-password",
        "/account"
    ];

    if (
        authPages.includes(pathname) ||
        pathname.startsWith("/patient/") ||
        pathname.startsWith("/doctor/") ||
        pathname.startsWith("/admin/")
    ) {
        return null;
    }

    return (
        <header className="max-w-[1440px] mx-auto px-5 sm:px-8 lg:px-[60px] py-6 lg:py-10">

            <nav className="flex items-center justify-between lg:grid lg:grid-cols-[1fr_auto_1fr]">

                {/* Logo */}
                <Link
                    href="/"
                    className="flex items-center gap-4"
                    onClick={() => setMenuOpen(false)}
                >
                    <span className="text-accent text-2xl font-bold">
                        ✚
                    </span>

                    <span className="text-heading text-xl font-bold">
                        MediSlot
                    </span>
                </Link>

                {/* Desktop Navigation */}
                <div className="hidden lg:flex items-center gap-7">

                    {navLinks.map((link) => (

                        <Link
                            key={link.href}
                            href={link.href}
                            aria-current={
                                isActive(link.href)
                                    ? "page"
                                    : undefined
                            }
                            className={`text-sm hover:text-brand ${
                                isActive(link.href)
                                    ? "text-heading font-semibold"
                                    : "text-ink"
                            }`}
                        >
                            {link.name}
                        </Link>

                    ))}

                </div>

                {/* Desktop Authentication Buttons */}
                <div className="hidden lg:flex justify-end items-center gap-3">

                    <span className="text-xs text-muted">
                        Public
                    </span>

                    <Link
                        href="/login"
                        className="btn-secondary"
                    >
                        Login
                    </Link>

                    <Link
                        href="/register"
                        className="btn-primary"
                    >
                        Register
                    </Link>

                </div>

                {/* Mobile Menu Button */}
                <button
                    type="button"
                    className="lg:hidden text-heading text-2xl"
                    aria-label="Toggle navigation menu"
                    aria-expanded={menuOpen}
                    aria-controls="mobile-menu"
                    onClick={() => setMenuOpen(!menuOpen)}
                >
                    {menuOpen ? "✕" : "☰"}
                </button>

            </nav>

            {/* Mobile Navigation */}
            {menuOpen && (

                <div
                    id="mobile-menu"
                    className="lg:hidden mt-5 p-5 rounded-xl bg-surface flex flex-col gap-4"
                >

                    {navLinks.map((link) => (

                        <Link
                            key={link.href}
                            href={link.href}
                            onClick={() => setMenuOpen(false)}
                            aria-current={
                                isActive(link.href)
                                    ? "page"
                                    : undefined
                            }
                            className={`text-sm ${
                                isActive(link.href)
                                    ? "font-bold text-heading"
                                    : "text-ink"
                            }`}
                        >
                            {link.name}
                        </Link>

                    ))}

                    <Link
                        href="/login"
                        className="btn-secondary"
                        onClick={() => setMenuOpen(false)}
                    >
                        Login
                    </Link>

                    <Link
                        href="/register"
                        className="btn-primary"
                        onClick={() => setMenuOpen(false)}
                    >
                        Register
                    </Link>

                </div>

            )}

        </header>
    );
}