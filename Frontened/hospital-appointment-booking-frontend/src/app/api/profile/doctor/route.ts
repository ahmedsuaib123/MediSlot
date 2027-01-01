import axios from "axios";
import { NextRequest, NextResponse } from "next/server";
import type { ProfileResponse, DoctorProfile } from "@/types/profile";
import { adminDoctorUpdateSchema } from "@/validations/admin-doctor.schema";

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

    let body: unknown;

    try {
        body = await request.json();
    } catch {
        return json("Invalid request body.", 400);
    }

    const validation = adminDoctorUpdateSchema.safeParse(body);

    if (!validation.success) {
        return json(
            validation.error.issues.map(issue => issue.message).join(" "),
            400
        );
    }

    const backend = axios.create({
        baseURL: process.env.API_URL || "http://localhost:3000",
        timeout: 15000,
        maxRedirects: 0,
        headers: {
            Authorization: `Bearer ${token}`
        }
    });

    try {
        const { data: me } = await backend.get<ProfileResponse>(
            "/auth/me"
        );

        // Only the authenticated doctor can update their profile
        if (me.account.role !== "DOCTOR") {
            return json("Doctor access required.", 403);
        }

        if (!me.profile || !("doctorid" in me.profile)) {
            return json("Doctor profile not found.", 404);
        }

        const doctorId = me.profile.doctorid;

        if (!Number.isSafeInteger(doctorId) || doctorId < 1) {
            return json("Invalid doctor profile.", 502);
        }

        const { data: result } = await backend.patch<{
            message: string;
            data: DoctorProfile;
        }>(
            `/doctors/${doctorId}`,
            validation.data
        );

        if (result.data?.doctorid !== doctorId) {
            return json(
                "Update could not be confirmed. Refresh before retrying.",
                502
            );
        }

        return NextResponse.json(
            {
                message: "Professional information updated successfully.",
                profile: result.data
            },
            {
                headers: {
                    "Cache-Control": "private, no-store"
                }
            }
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
                            : "Unable to update professional information.",
                    status
                );
            }
        }

        return json(
            "Update could not be confirmed. Refresh before retrying.",
            502
        );
    }
}