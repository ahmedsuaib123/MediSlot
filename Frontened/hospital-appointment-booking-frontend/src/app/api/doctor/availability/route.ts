import axios from "axios";
import { NextRequest, NextResponse } from "next/server";
import { backend, getSession } from "@/services/session";
import {
    availabilityDateSchema,
    availabilitySchema,
    availabilityResponseSchema
} from "@/validations/availability.schema";

const headers = {
    "Cache-Control": "private, no-store"
};

function json(message: string, status = 200) {
    return NextResponse.json({ message }, { status, headers });
}

async function handle(request: NextRequest) {
    if (
        request.method === "PUT" &&
        request.headers.get("origin") !== request.nextUrl.origin
    ) {
        return json("Invalid request origin.", 403);
    }

    try {
        // Authentication
        const session = await getSession();

        if (!session) {
            return json("Please log in first.", 401);
        }

        // Doctor Authorization
        if (session.account.role !== "DOCTOR") {
            return json("Doctor access required.", 403);
        }

        const config = {
            headers: {
                Authorization: `Bearer ${session.token}`
            },
            timeout: 20000
        };

        // Get Availability
        if (request.method === "GET") {
            const validation = availabilityDateSchema.safeParse(
                request.nextUrl.searchParams.get("date")
            );

            if (!validation.success) {
                return json("Select a valid date.", 400);
            }

            const response = await backend.get(
                "/slots/my-availability",
                {
                    ...config,
                    params: { date: validation.data }
                }
            );

            const result = availabilityResponseSchema.safeParse(
                response.data
            );

            if (
                !result.success ||
                result.data.slotDate !== validation.data
            ) {
                return json("Invalid availability response.", 502);
            }

            return NextResponse.json(result.data, { headers });
        }

        // Save Availability
        if (request.method === "PUT") {
            let body: unknown;

            try {
                body = await request.json();
            } catch {
                return json("Invalid request body.", 400);
            }

            const validation = availabilitySchema.safeParse(body);

            if (!validation.success) {
                return json(
                    validation.error.issues[0].message,
                    400
                );
            }

            const response = await backend.put(
                "/slots/my-availability",
                validation.data,
                config
            );

            const result = availabilityResponseSchema.safeParse(
                response.data
            );

            if (
                !result.success ||
                result.data.slotDate !== validation.data.slotDate
            ) {
                return json(
                    "Availability could not be confirmed. Reload the selected date.",
                    502
                );
            }

            return NextResponse.json(result.data, { headers });
        }

        return json("Method not allowed.", 405);
    } catch (error) {
        if (axios.isAxiosError(error)) {
            const status = error.response?.status;
            const message = error.response?.data?.message;

            if (status && status >= 400 && status < 500) {
                return json(
                    Array.isArray(message)
                        ? message.join(" ")
                        : typeof message === "string"
                            ? message
                            : "Availability request failed.",
                    status
                );
            }
        }

        return json(
            "Unable to confirm the availability request. Reload the selected date.",
            502
        );
    }
}

export async function GET(request: NextRequest) {
    return handle(request);
}

export async function PUT(request: NextRequest) {
    return handle(request);
}