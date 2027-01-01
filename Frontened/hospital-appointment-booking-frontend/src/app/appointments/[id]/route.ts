import axios from "axios";
import { NextRequest, NextResponse } from "next/server";
import type { Appointment } from "@/types/appointment";

type RouteParams = {
    params: Promise<{ id: string }>;
};

function json(data: unknown, status: number) {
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
    const token = request.cookies.get("medislot_session")?.value;

    if (!token) {
        return json({
            message: "Please log in first."
        }, 401);
    }

    const { id } = await params;
    const appointmentId = Number(id);

    if (
        !/^[1-9]\d*$/.test(id) ||
        !Number.isSafeInteger(appointmentId)
    ) {
        return json({
            message: "Invalid appointment ID."
        }, 400);
    }

    try {
        const api = process.env.API_URL || "http://localhost:3000";

        const response = await axios.get<Appointment>(
            `${api.replace(/\/$/, "")}/appointments/${appointmentId}`,
            {
                headers: {
                    Authorization: `Bearer ${token}`
                },
                timeout: 15000,
                maxRedirects: 0
            }
        );

        if (!response.data || response.data.id !== appointmentId) {
            return json({
                message: "Invalid appointment response."
            }, 502);
        }

        return json(response.data, 200);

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
                            : "Unable to retrieve appointment details."
                }, status);
            }

            if (error.code === "ECONNABORTED") {
                return json({
                    message: "Appointment details request timed out."
                }, 504);
            }
        }

        return json({
            message: "Unable to retrieve appointment details from the backend."
        }, 502);
    }
}