import { NextRequest, NextResponse } from "next/server";

// Resolve appointment notification links
function normalizeAppointmentLinks(payload: unknown) {
    if (
        !payload ||
        typeof payload !== "object" ||
        !("items" in payload) ||
        !Array.isArray(payload.items)
    ) {
        return payload;
    }

    return {
        ...payload,
        items: payload.items.map(item => {
            if (
                !item ||
                typeof item.type !== "string" ||
                !item.type.startsWith("APPOINTMENT_") ||
                typeof item.message !== "string"
            ) {
                return item;
            }

            const match = item.message.match(/^Booking #([1-9]\d*)\b/);

            if (!match) {
                return item;
            }

            const appointmentId = Number(match[1]);

            if (!Number.isSafeInteger(appointmentId)) {
                return item;
            }

            // Doctor appointment notification
            if (item.actionUrl === "/doctor/appointments") {
                return {
                    ...item,
                    actionUrl: `/doctor/appointments?appointmentId=${appointmentId}`
                };
            }

            // Admin appointment notification
            if (item.actionUrl === "/admin/appointments") {
                const params = new URLSearchParams({
                    q: `Booking #${appointmentId}`,
                    appointmentId: String(appointmentId)
                });

                return {
                    ...item,
                    actionUrl: `/admin/appointments?${params.toString()}`
                };
            }

            return item;
        })
    };
}

async function forward(request: NextRequest) {
    const token = request.cookies.get("medislot_session")?.value;

    if (!token) {
        return NextResponse.json(
            { message: "Please login first." },
            { status: 401 }
        );
    }

    const update = request.method === "PATCH";

    if (
        update &&
        request.headers.get("origin") !== request.nextUrl.origin
    ) {
        return NextResponse.json(
            { message: "Invalid request origin." },
            { status: 403 }
        );
    }

    const all =
        update &&
        request.nextUrl.searchParams.get("action") === "all";

    const path = update
        ? (
            all
                ? "/notifications/inbox/read-all"
                : "/notifications/inbox/read"
        )
        : "/notifications/inbox" + request.nextUrl.search;

    try {
        const api = process.env.API_URL || "http://localhost:3000";

        const response = await fetch(
            api.replace(/\/$/, "") + path,
            {
                method: request.method,
                headers: {
                    Authorization: `Bearer ${token}`,
                    ...(update && !all
                        ? { "Content-Type": "application/json" }
                        : {})
                },
                body: update && !all
                    ? await request.text()
                    : undefined,
                cache: "no-store",
                redirect: "error",
                signal: AbortSignal.timeout(10000)
            }
        );

        if (!response.ok) {
            return NextResponse.json(
                { message: "Unable to process notifications." },
                { status: response.status }
            );
        }

        const data = await response.json();

        return NextResponse.json(
            update ? data : normalizeAppointmentLinks(data),
            {
                headers: {
                    "Cache-Control": "private, no-store"
                }
            }
        );

    } catch {
        return NextResponse.json(
            { message: "Unable to connect to server." },
            { status: 502 }
        );
    }
}

export { forward as GET, forward as PATCH };