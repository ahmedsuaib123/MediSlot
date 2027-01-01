import axios from "axios";

import {
    NextRequest,
    NextResponse
} from "next/server";

import type {
    AuthMeResponse
} from "@/types/auth";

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

async function handle(
    request: NextRequest,
    create: boolean
) {

    // Validate request origin

    if (
        request.headers.get("origin") !==
        request.nextUrl.origin
    ) {
        return json(
            "Invalid request origin.",
            403
        );
    }

    // Read authentication token

    const token = request.cookies
        .get("medislot_session")?.value;

    if (!token) {
        return json(
            "Please log in first.",
            401
        );
    }

    // Parse request body

    let body;

    try {

        body = await request.json();

        if (
            !body ||
            typeof body !== "object" ||
            Array.isArray(body)
        ) {
            return json(
                "Invalid request body.",
                400
            );
        }

    } catch {

        return json(
            "Invalid request body.",
            400
        );

    }

    const {
        id,
        specialization,
        consultationFee,
        experienceYear
    } = body;

    // Validate doctor ID

    if (
        !create &&
        (
            !Number.isSafeInteger(id) ||
            id < 1
        )
    ) {
        return json(
            "Invalid doctor ID.",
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

        // Verify admin authorization

        const { data: me } =
            await backend.get<AuthMeResponse>(
                "/auth/me"
            );

        if (me.account.role !== "ADMIN") {

            return json(
                "Administrator access required.",
                403
            );
        }

        const professional = {
            specialization,
            consultationFee,
            experienceYear
        };

        // ==========================================
        // CREATE DOCTOR
        // ==========================================

        if (create) {

            const {
                fullname,
                email,
                contact,
                age,
                gender,
                bloodgroup,
                password
            } = body;

            const { data } = await backend.post(
                "/doctors/create-doctor",
                {
                    fullname,
                    email,
                    contact,
                    age,
                    gender,
                    bloodgroup,
                    password,
                    ...professional
                }
            );

            if (
                !Number.isSafeInteger(
                    data.data?.doctor?.doctorid
                )
            ) {

                return json(
                    "Creation could not be confirmed. Refresh before retrying.",
                    502
                );

            }

            return json(
                "Doctor created. Email verification is required.",
                201
            );

        }

        // ==========================================
        // UPDATE DOCTOR
        // ==========================================

        const { data } = await backend.patch(
            `/doctors/${id}`,
            professional
        );

        if (data.data?.doctorid !== id) {

            return json(
                "Update could not be confirmed. Refresh before retrying.",
                502
            );

        }

        return json(
            "Doctor information updated."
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
                            : "Request failed.",

                    status

                );

            }
        }

        return json(

            create

                ? "Creation or email delivery could not be confirmed. Refresh the list before retrying. If the doctor exists, use the email verification/resend OTP page."

                : "Update could not be confirmed. Refresh before retrying.",

            502

        );

    }

}

export async function POST(
    request: NextRequest
) {
    return handle(request, true);
}

export async function PATCH(
    request: NextRequest
) {
    return handle(request, false);
}