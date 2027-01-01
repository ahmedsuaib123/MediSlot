import axios from "axios";
import { NextRequest, NextResponse } from "next/server";
import type { AuthMeResponse } from "@/types/auth";
import type { Appointment } from "@/types/appointment";

function json(message: string, status = 200) {
    return NextResponse.json(
        { message },
        {
            status,
            headers: {
                "Cache-Control": "private, no-store"
            }
        }
    );
}

export async function PATCH(request: NextRequest) {
    if (request.headers.get("origin") !== request.nextUrl.origin) {
        return json("Invalid request origin.", 403);
    }

    const token = request.cookies.get("medislot_session")?.value;

    if (!token) {
        return json("Please log in first.", 401);
    }

    let body;

    try {
        body = await request.json();
    } catch {
        return json("Invalid request body.", 400);
    }

    const { id, action = "cancel" } = body ?? {};

    if (!Number.isSafeInteger(id) || id < 1) {
        return json("Invalid appointment ID.", 400);
    }

    if (action !== "cancel" && action !== "complete") {
        return json("Invalid appointment action.", 400);
    }

    const backend = axios.create({
        baseURL: process.env.API_URL || "http://localhost:3000",
        headers: {
            Authorization: `Bearer ${token}`
        },
        timeout: 60000,
        maxRedirects: 0
    });

    try {
        const { data: me } =
            await backend.get<AuthMeResponse>("/auth/me");

        if (me.account.role !== "ADMIN") {
            return json("Administrator access required.", 403);
        }

        const { data } = await backend.patch<Appointment>(
            `/appointments/${id}/${action}`
        );

        const expectedStatus =
            action === "complete" ? "COMPLETED" : "CANCELLED";

        if (
            data.id !== id ||
            data.status !== expectedStatus
        ) {
            return json(
                "Appointment update could not be confirmed. Refresh before retrying.",
                502
            );
        }

        return json(
            action === "complete"
                ? "Appointment completed successfully."
                : "Appointment cancelled successfully."
        );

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
                            : "Appointment update failed.",
                    status
                );
            }
        }

        return json(
            "Appointment update could not be confirmed. Refresh before retrying.",
            502
        );
    }
}