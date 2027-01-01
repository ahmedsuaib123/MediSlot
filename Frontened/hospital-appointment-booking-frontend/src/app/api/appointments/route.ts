import axios from "axios";

import {
    NextRequest,
    NextResponse
} from "next/server";

import type { Appointment } from "@/types/appointment";

function json(data: unknown, status: number) {
    return NextResponse.json(data, {
        status,
        headers: {
            "Cache-Control": "no-store"
        }
    });
}

export async function POST(request: NextRequest) {

    const origin = request.headers.get("origin");

    if (origin !== request.nextUrl.origin) {
        return json(
            { message: "Invalid request origin." },
            403
        );
    }

    const token = request.cookies.get(
        "medislot_session"
    )?.value;

    if (!token) {
        return json(
            { message: "Please log in first." },
            401
        );
    }

    let body;

    try {
        body = await request.json();

    } catch {
        return json(
            { message: "Invalid request body." },
            400
        );
    }

    const slotId = body?.slotId;
    const reason = body?.reason;

    // Server-side validation
    if (
        !Number.isSafeInteger(slotId) ||
        slotId < 1 ||
        typeof reason !== "string" ||
        !reason.trim() ||
        reason.trim().length > 500
    ) {
        return json({
            message: "Select a slot and enter a valid reason."
        }, 400);
    }

    try {
        const response = await axios.post<Appointment>(
            `${process.env.API_URL || "http://localhost:3000"}/appointments`,

            {
                slotId,
                reason: reason.trim()
            },

            {
                headers: {
                    Authorization: `Bearer ${token}`
                },

                timeout: 60000,
                maxRedirects: 0
            }
        );

        return json(
            response.data,
            response.status
        );

    } catch (error) {

        if (axios.isAxiosError(error)) {

            const status = error.response?.status;
            const message = error.response?.data?.message;

            if (status && status >= 400 && status < 500) {

                return json({
                    message:
                        typeof message === "string" ||
                        Array.isArray(message)
                            ? message
                            : "Booking request failed."
                }, status);
            }
        }

        return json({
            message: "Booking result could not be confirmed. Check your appointments before trying again."
        }, 502);
    }
}