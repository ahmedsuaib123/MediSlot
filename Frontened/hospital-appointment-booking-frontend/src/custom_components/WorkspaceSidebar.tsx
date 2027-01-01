import Link from "next/link";
import type { Role } from "@/types/auth";

type View =
    | "dashboard"
    | "users"
    | "doctors"
    | "patients"
    | "appointments"
    | "availability";

type MenuItem = {
    label: string;
    href: string;
    view?: View;
    icon: string;
};

type SidebarProps = {
    role: Role;
    view: View;
};

const icons = {
    dashboard: "M3 3h7v7H3z M14 3h7v7h-7z M3 14h7v7H3z M14 14h7v7h-7z",
    users: "M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2 M9 11a4 4 0 1 0 0-8 4 4 0 0 0 0 8 M22 21v-2a4 4 0 0 0-3-3.9 M16 3a4 4 0 0 1 0 8",
    doctor: "M4 12h16 M12 4v16",
    patient: "M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2 M12 11a4 4 0 1 0 0-8 4 4 0 0 0 0 8",
    calendar: "M3 7h18v14H3z M7 3v6 M17 3v6 M3 12h18",
    availability: "M12 22a10 10 0 1 0 0-20 10 10 0 0 0 0 20 M12 6v6l4 2",
    search: "M10 18a8 8 0 1 0 0-16 8 8 0 0 0 0 16 M16 16l5 5"
};

const titles: Record<Role, string> = {
    ADMIN: "Admin Workspace",
    DOCTOR: "Doctor Workspace",
    PATIENT: "Patient Workspace"
};

const menus: Record<Role, MenuItem[]> = {
    ADMIN: [
        {
            label: "Dashboard",
            href: "/admin/dashboard",
            view: "dashboard",
            icon: icons.dashboard
        },
        {
            label: "Users",
            href: "/admin/users",
            view: "users",
            icon: icons.users
        },
        {
            label: "Doctors",
            href: "/admin/doctors",
            view: "doctors",
            icon: icons.doctor
        },
        {
            label: "Patients",
            href: "/admin/patients",
            view: "patients",
            icon: icons.patient
        },
        {
            label: "Appointments",
            href: "/admin/appointments",
            view: "appointments",
            icon: icons.calendar
        },
        {
            label: "Availability",
            href: "/admin/availability",
            view: "availability",
            icon: icons.availability
        }
    ],

    DOCTOR: [
        {
            label: "Dashboard",
            href: "/doctor/dashboard",
            view: "dashboard",
            icon: icons.dashboard
        },
        {
            label: "My Appointments",
            href: "/doctor/appointments",
            view: "appointments",
            icon: icons.calendar
        },
        {
            label: "Availability",
            href: "/doctor/availability",
            view: "availability",
            icon: icons.availability
        }
    ],

    PATIENT: [
        {
            label: "Dashboard",
            href: "/patient/dashboard",
            view: "dashboard",
            icon: icons.dashboard
        },
        {
            label: "Find Doctors",
            href: "/doctors",
            icon: icons.search
        },
        {
            label: "My Appointments",
            href: "/patient/appointments",
            view: "appointments",
            icon: icons.calendar
        }
    ]
};

export default function WorkspaceSidebar({
    role,
    view
}: SidebarProps) {
    return (
        <aside className="rounded-2xl border border-line bg-surface p-3 shadow-sm">
            <p className="px-3 py-3 text-xs font-semibold text-muted">
                {titles[role]}
            </p>

            <nav
                aria-label={`${titles[role]} navigation`}
                className="flex flex-wrap gap-1.5 lg:flex-col"
            >
                {menus[role].map(item => {
                    const active = item.view === view;

                    return (
                        <Link
                            key={item.href}
                            href={item.href}
                            prefetch={false}
                            aria-current={active ? "page" : undefined}
                            className={`flex items-center gap-3 rounded-xl px-3 py-3 text-sm font-medium transition-colors ${
                                active
                                    ? "bg-brand text-white"
                                    : "text-heading hover:bg-hero"
                            }`}
                        >
                            <svg
                                width="18"
                                height="18"
                                viewBox="0 0 24 24"
                                fill="none"
                                stroke="currentColor"
                                strokeWidth="1.7"
                                strokeLinecap="round"
                                strokeLinejoin="round"
                                className="shrink-0"
                                aria-hidden="true"
                            >
                                <path d={item.icon} />
                            </svg>

                            <span>{item.label}</span>
                        </Link>
                    );
                })}
            </nav>
        </aside>
    );
}