import axios from "axios";

import {
    NextRequest,
    NextResponse
} from "next/server";

import type { Appointment } from "@/types/appointment";


type RouteParams = {

    params: Promise<{
        id: string;
    }>;
};


function json(data: unknown, status: number) {

    return NextResponse.json(data, {

        status,

        headers: {
            "Cache-Control": "no-store"
        }
    });
}


export async function PATCH(

    request: NextRequest,

    { params }: RouteParams

) {

    // Origin validation

    if (
        request.headers.get("origin") !==
        request.nextUrl.origin
    ) {

        return json({
            message: "Invalid request origin."
        }, 403);
    }


    // Authentication

    const token = request.cookies.get(
        "medislot_session"
    )?.value;

    if (!token) {

        return json({
            message: "Please log in first."
        }, 401);
    }


    // Validate appointment ID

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

        const response = await axios.patch<Appointment>(

            `${process.env.API_URL || "http://localhost:3000"}/appointments/${appointmentId}/cancel`,

            {},

            {
                headers: {
                    Authorization: `Bearer ${token}`
                },

                maxRedirects: 0,
                timeout: 60000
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
                            : "Cancellation failed."

                }, status);
            }
        }

        return json({

            message: "Cancellation result could not be confirmed. Refresh your appointments before trying again."

        }, 502);
    }
}