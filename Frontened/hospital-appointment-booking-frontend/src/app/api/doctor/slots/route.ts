import axios from "axios";
import { NextRequest, NextResponse } from "next/server";
import type { AuthMeResponse } from "@/types/auth";

const backend = axios.create({
    baseURL: process.env.API_URL || "http://localhost:3000",
    timeout: 20000,
    maxRedirects: 0
});

type DoctorMe = AuthMeResponse & {
    profile: {
        doctorid: number;
    } | null;
};

type Action = "create" | "update" | "delete";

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

async function handle(
    request: NextRequest,
    action: Action
) {
    if (
        request.headers.get("origin") !==
        request.nextUrl.origin
    ) {
        return json("Invalid request origin.", 403);
    }

    const token = request.cookies.get(
        "medislot_session"
    )?.value;

    if (!token) {
        return json("Please log in first.", 401);
    }

    const id = Number(
        request.nextUrl.searchParams.get("id")
    );

    if (
        action !== "create" &&
        (!Number.isSafeInteger(id) || id <= 0)
    ) {
        return json("Invalid slot ID.", 400);
    }

    const headers = {
        Authorization: `Bearer ${token}`
    };

    try {
        const { data: me } =
            await backend.get<DoctorMe>(
                "/auth/me",
                { headers }
            );

        if (
            me.account.role !== "DOCTOR" ||
            !me.profile ||
            !Number.isInteger(me.profile.doctorid)
        ) {
            return json(
                "Only doctors can manage their slots.",
                403
            );
        }

        // Delete Slot

        if (action === "delete") {
            await backend.delete(
                `/slots/${id}`,
                { headers }
            );

            return json(
                "Slot deleted successfully."
            );
        }

        let body;

        try {
            body = await request.json();
        } catch {
            return json("Invalid request body.", 400);
        }

        const {
            slotDate,
            start_time,
            end_time
        } = body ?? {};

        const datePattern = /^\d{4}-\d{2}-\d{2}$/;
        const timePattern = /^([01]\d|2[0-3]):[0-5]\d$/;

        if (
            typeof slotDate !== "string" ||
            !datePattern.test(slotDate) ||
            typeof start_time !== "string" ||
            !timePattern.test(start_time) ||
            typeof end_time !== "string" ||
            !timePattern.test(end_time)
        ) {
            return json(
                "Enter a valid date and time.",
                400
            );
        }

        const parsedDate = new Date(
            `${slotDate}T00:00:00Z`
        );

        if (
            !Number.isFinite(parsedDate.getTime()) ||
            parsedDate.toISOString().slice(0, 10)
                !== slotDate
        ) {
            return json("Enter a valid date.", 400);
        }

        if (start_time >= end_time) {
            return json(
                "End time must be after start time.",
                400
            );
        }

        const start = Date.parse(
            `${slotDate}T${start_time}:00+06:00`
        );

        if (
            !Number.isFinite(start) ||
            start <= Date.now()
        ) {
            return json(
                "Slot start time must be in the future.",
                400
            );
        }

        const slot = {
            slotDate,
            start_time,
            end_time
        };

        // Create Slot

        if (action === "create") {
            await backend.post(
                "/slots/create-slot",
                {
                    ...slot,
                    doctorId: me.profile.doctorid
                },
                { headers }
            );

            return json(
                "Slot created successfully.",
                201
            );
        }

        // Update Slot

        await backend.patch(
            `/slots/${id}`,
            slot,
            { headers }
        );

        return json(
            "Slot updated successfully."
        );

    } catch (error) {

        if (axios.isAxiosError(error)) {
            const status = error.response?.status;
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
                            : "Slot operation failed.",
                    status
                );
            }
        }

        return json(
            "Request could not be confirmed. Refresh before retrying.",
            502
        );
    }
}

export function POST(request: NextRequest) {
    return handle(request, "create");
}

export function PATCH(request: NextRequest) {
    return handle(request, "update");
}

export function DELETE(request: NextRequest) {
    return handle(request, "delete");
}