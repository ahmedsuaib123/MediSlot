"use client";

import { useEffect, useState } from "react";
import {
    ResponsiveContainer,
    PieChart,
    Pie,
    Cell,
    Tooltip,
    BarChart,
    Bar,
    XAxis,
    YAxis,
    CartesianGrid,
    Legend
} from "recharts";
import type { Role } from "@/types/auth";

type Status = "BOOKED" | "COMPLETED" | "CANCELLED" | "NO_SHOW";

type AnalyticsData = {
    role: Role;
    statuses: {
        status: Status;
        count: number;
    }[];
    trend: {
        label: string;
        patients?: number;
        doctors?: number;
        appointments?: number;
    }[];
};

const statusInfo = {
    BOOKED: {
        label: "Booked",
        color: "var(--chart-booked)"
    },
    COMPLETED: {
        label: "Completed",
        color: "var(--chart-completed)"
    },
    CANCELLED: {
        label: "Cancelled",
        color: "var(--chart-cancelled)"
    },
    NO_SHOW: {
        label: "No show",
        color: "var(--chart-no-show)"
    }
};

const trendInfo = {
    ADMIN: {
        title: "Registration trend",
        detail: "Patient and doctor accounts · Last 6 months"
    },
    DOCTOR: {
        title: "Upcoming appointments",
        detail: "Booked appointments · Next 7 days (MM-DD)"
    },
    PATIENT: {
        title: "Appointment history",
        detail: "All appointment statuses · Last 6 months, up to today"
    }
};

const tooltipStyle = {
    backgroundColor: "var(--card-background)",
    borderColor: "var(--border-color)",
    color: "var(--text-color)",
    borderRadius: "10px"
};

export default function DashboardCharts({ role }: { role: Role }) {
    const [data, setData] = useState<AnalyticsData | null>(null);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");
    const [revision, setRevision] = useState(0);

    // Load analytics
    useEffect(() => {
        const controller = new AbortController();

        async function load() {
            try {
                const response = await fetch("/api/analytics", {
                    cache: "no-store",
                    signal: controller.signal
                });

                if (!response.ok) {
                    throw new Error(
                        response.status === 401
                            ? "Session expired. Please log in again."
                            : "Unable to load dashboard analytics."
                    );
                }

                const result: AnalyticsData = await response.json();

                if (
                    result.role !== role ||
                    !Array.isArray(result.statuses) ||
                    !Array.isArray(result.trend)
                ) {
                    throw new Error("Invalid analytics response.");
                }

                if (!controller.signal.aborted) {
                    setData(result);
                    setError("");
                }
            } catch (err) {
                if (!controller.signal.aborted) {
                    setData(null);
                    setError(
                        err instanceof Error
                            ? err.message
                            : "Unable to load analytics."
                    );
                }
            } finally {
                if (!controller.signal.aborted) {
                    setLoading(false);
                }
            }
        }

        void load();

        return () => controller.abort();
    }, [role, revision]);

    function refresh() {
        setLoading(true);
        setError("");
        setRevision(value => value + 1);
    }

    // Prepare donut chart data
    const pieData = data?.statuses.map(item => ({
        name: statusInfo[item.status].label,
        count: item.count,
        color: statusInfo[item.status].color
    })) ?? [];

    const total = pieData.reduce(
        (sum, item) => sum + item.count,
        0
    );

    const hasTrend = data?.trend.some(item =>
        (item.patients ?? 0) +
        (item.doctors ?? 0) +
        (item.appointments ?? 0) > 0
    );

    return (
        <section className="min-w-0 space-y-4">
            <div className="flex items-center justify-between gap-3">
                <h2 className="text-xl font-bold text-heading">
                    Dashboard Analytics
                </h2>

                <button
                    type="button"
                    disabled={loading}
                    onClick={refresh}
                    className="btn-secondary"
                >
                    {loading ? "Loading..." : "Refresh"}
                </button>
            </div>

            {error && (
                <p
                    role="alert"
                    className="rounded-xl bg-red-50 p-4 text-sm text-red-700"
                >
                    {error}
                </p>
            )}

            {!data && loading && (
                <p className="rounded-xl bg-surface p-6 text-sm text-muted">
                    Loading analytics...
                </p>
            )}

            {data && (
                <div className="grid min-w-0 gap-5 xl:grid-cols-2">

                    {/* Appointment Status Chart */}
                    <article className="min-w-0 rounded-2xl
                        border border-line bg-surface p-5">

                        <h3 className="font-bold text-heading">
                            Appointment Status
                        </h3>

                        <p className="mt-1 text-xs text-muted">
                            All appointment records · {total} total
                        </p>

                        {total > 0 ? (
                            <ResponsiveContainer width="100%" height={240}>
                                <PieChart>
                                    <Pie
                                        data={pieData}
                                        dataKey="count"
                                        nameKey="name"
                                        innerRadius={55}
                                        outerRadius={88}
                                        stroke="var(--card-background)"
                                        isAnimationActive={false}
                                    >
                                        {pieData.map(item => (
                                            <Cell
                                                key={item.name}
                                                fill={item.color}
                                            />
                                        ))}
                                    </Pie>

                                    <Tooltip
                                        contentStyle={tooltipStyle}
                                        itemStyle={{
                                            color: "var(--text-color)"
                                        }}
                                    />
                                </PieChart>
                            </ResponsiveContainer>
                        ) : (
                            <div className="flex h-[240px] items-center
                                justify-center text-sm text-muted">
                                No appointment records yet.
                            </div>
                        )}

                        <div className="grid grid-cols-2 gap-2">
                            {pieData.map(item => (
                                <div
                                    key={item.name}
                                    className="flex items-center gap-2
                                        rounded-lg bg-page p-2 text-xs text-heading"
                                >
                                    <span
                                        aria-hidden="true"
                                        className="h-3 w-3 shrink-0 rounded-full"
                                        style={{
                                            backgroundColor: item.color
                                        }}
                                    />

                                    <span>
                                        {item.name}: <strong>{item.count}</strong>
                                    </span>
                                </div>
                            ))}
                        </div>
                    </article>

                    {/* Role-Based Trend Chart */}
                    <article className="min-w-0 rounded-2xl
                        border border-line bg-surface p-5">

                        <h3 className="font-bold text-heading">
                            {trendInfo[role].title}
                        </h3>

                        <p className="mt-1 text-xs text-muted">
                            {trendInfo[role].detail}
                        </p>

                        {hasTrend ? (
                            <ResponsiveContainer width="100%" height={290}>
                                <BarChart
                                    data={data.trend}
                                    margin={{
                                        top: 24,
                                        right: 4,
                                        bottom: 4,
                                        left: 0
                                    }}
                                >
                                    <CartesianGrid
                                        stroke="var(--border-color)"
                                        strokeDasharray="3 3"
                                        vertical={false}
                                    />

                                    <XAxis
                                        dataKey="label"
                                        stroke="var(--border-color)"
                                        tick={{
                                            fontSize: 11,
                                            fill: "var(--muted)"
                                        }}
                                    />

                                    <YAxis
                                        allowDecimals={false}
                                        width={32}
                                        stroke="var(--border-color)"
                                        tick={{
                                            fill: "var(--muted)"
                                        }}
                                    />

                                    <Tooltip
                                        contentStyle={tooltipStyle}
                                        labelStyle={{
                                            color: "var(--heading)"
                                        }}
                                        itemStyle={{
                                            color: "var(--text-color)"
                                        }}
                                        cursor={{
                                            fill: "var(--hero-background)"
                                        }}
                                    />

                                    <Legend
                                        formatter={value => (
                                            <span className="text-ink">
                                                {value}
                                            </span>
                                        )}
                                    />

                                    {role === "ADMIN" ? (
                                        <>
                                            <Bar
                                                dataKey="patients"
                                                name="Patients"
                                                fill="var(--chart-booked)"
                                                radius={[4, 4, 0, 0]}
                                                isAnimationActive={false}
                                            />

                                            <Bar
                                                dataKey="doctors"
                                                name="Doctors"
                                                fill="var(--chart-completed)"
                                                radius={[4, 4, 0, 0]}
                                                isAnimationActive={false}
                                            />
                                        </>
                                    ) : (
                                        <Bar
                                            dataKey="appointments"
                                            name="Appointments"
                                            fill="var(--chart-booked)"
                                            radius={[4, 4, 0, 0]}
                                            isAnimationActive={false}
                                        />
                                    )}
                                </BarChart>
                            </ResponsiveContainer>
                        ) : (
                            <div className="flex h-[290px] items-center
                                justify-center text-sm text-muted">
                                No records during this period.
                            </div>
                        )}
                    </article>
                </div>
            )}
        </section>
    );
}