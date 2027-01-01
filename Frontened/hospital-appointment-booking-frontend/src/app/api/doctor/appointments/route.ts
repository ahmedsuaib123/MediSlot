import axios from "axios";

import {
    NextRequest,
    NextResponse
} from "next/server";

import type {
    AuthMeResponse
} from "@/types/auth";

import type {
    Appointment
} from "@/types/appointment";


function json(
    message: string,
    status = 200
) {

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


export async function PATCH(
    request: NextRequest
) {

    if (
        request.headers.get("origin") !==
        request.nextUrl.origin
    ) {

        return json(
            "Invalid request origin.",
            403
        );

    }


    const token = request.cookies
        .get("medislot_session")?.value;


    if (!token) {

        return json(
            "Please log in first.",
            401
        );

    }


    let body;


    try {

        body = await request.json();

    } catch {

        return json(
            "Invalid request body.",
            400
        );

    }


    const { id, action } = body ?? {};


    if (

        !Number.isSafeInteger(id) ||

        id < 1 ||

        ![
            "complete",
            "no-show",
            "cancel"
        ].includes(action)

    ) {

        return json(
            "Invalid appointment or action.",
            400
        );

    }


    const backend = axios.create({

        baseURL:
            process.env.API_URL ||
            "http://localhost:3000",

        timeout: 60000,

        maxRedirects: 0,

        headers: {
            Authorization: `Bearer ${token}`
        }

    });


    try {

        const { data: me } =
            await backend.get<AuthMeResponse>(
                "/auth/me"
            );


        if (me.account.role !== "DOCTOR") {

            return json(
                "Only doctors can manage these appointments.",
                403
            );

        }


        const { data: appointment } =
            await backend.patch<Appointment>(

                `/appointments/${id}/${action}`

            );


        const status = action === "complete"

            ? "COMPLETED"

            : action === "no-show"

                ? "NO_SHOW"

                : "CANCELLED";


        if (

            appointment.id !== id ||

            appointment.status !== status

        ) {

            return json(
                "Result could not be confirmed. Refresh before retrying.",
                502
            );

        }


        return json(

            `Appointment marked as ${
                status.replace("_", " ").toLowerCase()
            }.`

        );


    } catch (error) {

        if (axios.isAxiosError(error)) {

            const status =
                error.response?.status;

            const message =
                error.response?.data?.message;


            if (
                status &&
                status >= 400 &&
                status < 500
            ) {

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
            "Result could not be confirmed. Refresh before retrying.",
            502
        );

    }

}