import axios from "axios";
import { NextResponse } from "next/server";
import { backend, getSession } from "@/services/session";

type RouteProps = {
    params: Promise<{ id: string }>;
};

const headers = {
    "Cache-Control": "private, no-store"
};

function json(message: string, status: number) {
    return NextResponse.json({ message }, { status, headers });
}

export async function GET(
    _request: Request,
    { params }: RouteProps
) {
    const { id } = await params;
    const doctorId = Number(id);

    // Validate Doctor ID
    if (
        !/^[1-9]\d*$/.test(id) ||
        !Number.isSafeInteger(doctorId) ||
        doctorId > 2147483647
    ) {
        return json("Invalid doctor ID.", 400);
    }

    try {
        // Validate Authentication
        const session = await getSession();

        if (!session) {
            return json("Please log in first.", 401);
        }

        // Validate Admin Authorization
        if (session.account.role !== "ADMIN") {
            return json("Administrator access required.", 403);
        }

        // Fetch Doctor Details
        const response = await backend.get(`/doctors/${doctorId}`, {
            headers: {
                Authorization: `Bearer ${session.token}`
            }
        });

        return NextResponse.json(response.data, { headers });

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
                            : "Unable to load doctor details.",
                    status
                );
            }
        }

        return json("Unable to load doctor details.", 502);
    }
}