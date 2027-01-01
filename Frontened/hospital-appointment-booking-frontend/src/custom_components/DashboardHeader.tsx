import Link from "next/link";
import type { Role } from "@/types/auth";

type DashboardHeaderProps = {
    role: Role;
    pathname: string;
};

const roleLabels: Record<Role, string> = {
    ADMIN: "Admin",
    DOCTOR: "Doctor",
    PATIENT: "Patient"
};

const pageLabels: Record<string, string> = {
    "/admin/dashboard": "Dashboard",
    "/admin/users": "Users",
    "/admin/doctors": "Doctors",
    "/admin/patients": "Patients",
    "/admin/appointments": "Appointments",

    "/doctor/dashboard": "Dashboard",
    "/doctor/appointments": "My Appointments",
    "/doctor/availability": "Availability",

    "/patient/dashboard": "Dashboard",
    "/patient/appointments": "My Appointments"
};

export default function DashboardHeader({
    role,
    pathname
}: DashboardHeaderProps) {
    const root = `/${role.toLowerCase()}`;
    const dashboard = `${root}/dashboard`;
    const pageLabel = pageLabels[pathname];

    if (!pathname.startsWith(`${root}/`) || !pageLabel) {
        return null;
    }

    return (
        <div className="mx-auto w-full max-w-[1440px]
            px-5 py-5 sm:px-8 lg:px-[60px]">

            <nav aria-label="Breadcrumb">
                <ol className="flex items-center gap-2 text-sm text-muted">

                    <li>
                        {pathname === dashboard ? (
                            <span>{roleLabels[role]}</span>
                        ) : (
                            <Link
                                href={dashboard}
                                className="hover:text-brand"
                            >
                                {roleLabels[role]}
                            </Link>
                        )}
                    </li>

                    <li aria-hidden="true">
                        <svg
                            width="14"
                            height="14"
                            viewBox="0 0 24 24"
                            fill="none"
                            stroke="currentColor"
                            strokeWidth="2"
                            strokeLinecap="round"
                            strokeLinejoin="round"
                        >
                            <path d="m9 18 6-6-6-6" />
                        </svg>
                    </li>

                    <li
                        aria-current="page"
                        className="font-semibold text-heading"
                    >
                        {pageLabel}
                    </li>
                </ol>
            </nav>
        </div>
    );
}