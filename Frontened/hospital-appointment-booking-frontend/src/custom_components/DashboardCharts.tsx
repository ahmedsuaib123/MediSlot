"use client";

import dynamic from "next/dynamic";
import type { Role } from "@/types/auth";

const Charts = dynamic(
    () => import("@/custom_components/DashboardChartsContent"),
    {
        ssr: false,
        loading: () => (
            <section
                aria-busy="true"
                className="min-w-0 space-y-4"
            >
                <h2 className="text-xl font-bold text-heading">
                    Dashboard Analytics
                </h2>

                <p role="status" className="text-sm text-muted">
                    Loading charts...
                </p>

                <div className="grid gap-5 xl:grid-cols-2">
                    {[1, 2].map(id => (
                        <div
                            key={id}
                            aria-hidden="true"
                            className="h-[350px] animate-pulse rounded-2xl
                                border border-line bg-surface"
                        />
                    ))}
                </div>
            </section>
        )
    }
);

export default function DashboardCharts({ role }: { role: Role }) {
    return <Charts role={role} />;
}