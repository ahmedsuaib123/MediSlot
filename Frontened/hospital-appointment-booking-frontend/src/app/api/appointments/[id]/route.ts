import axios from "axios";
import { NextRequest, NextResponse } from "next/server";
import type { Appointment } from "@/types/appointment";

type RouteParams = {
    params: Promise<{ id: string }>;
};

function json(data: unknown, status = 200) {
    return NextResponse.json(data, {
        status,
        headers: {
            "Cache-Control": "private, no-store"
        }
    });
}

export async function GET(
    request: NextRequest,
    { params }: RouteParams
) {
    // Authentication
    const token = request.cookies.get("medislot_session")?.value;

    if (!token) {
        return json({ message: "Please log in first." }, 401);
    }

    // Validate Appointment ID
    const { id } = await params;
    const appointmentId = Number(id);

    if (
        !/^[1-9]\d*$/.test(id) ||
        !Number.isSafeInteger(appointmentId) ||
        appointmentId > 2147483647
    ) {
        return json({ message: "Invalid appointment ID." }, 400);
    }

    const apiUrl = (
        process.env.API_URL || "http://localhost:3000"
    ).replace(/\/$/, "");

    try {
        // Get Appointment Details
        const response = await axios.get<Appointment>(
            `${apiUrl}/appointments/${appointmentId}`,
            {
                headers: {
                    Authorization: `Bearer ${token}`
                },
                timeout: 15000,
                maxRedirects: 0,
                signal: request.signal
            }
        );

        if (response.data?.id !== appointmentId) {
            return json({
                message: "Invalid appointment details response."
            }, 502);
        }

        return json(response.data, 200);
    } catch (error) {
        if (axios.isAxiosError(error)) {
            const status = error.response?.status;
            const message = error.response?.data?.message;

            if (status && status >= 400 && status < 500) {
                return json({
                    message: Array.isArray(message)
                        ? message.join(" ")
                        : typeof message === "string"
                            ? message
                            : "Unable to load appointment details."
                }, status);
            }
        }

        return json({
            message: "Unable to load appointment details. Please try again."
        }, 502);
    }
}