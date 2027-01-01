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
    return NextResponse.json(
        { message },
        { status, headers }
    );
}

export async function GET(
    _request: Request,
    { params }: RouteProps
) {
    const { id } = await params;
    const patientId = Number(id);

    // Validate Patient ID
    if (
        !/^[1-9]\d*$/.test(id) ||
        !Number.isSafeInteger(patientId) ||
        patientId > 2147483647
    ) {
        return json("Invalid patient ID.", 400);
    }

    try {
        // Authentication Validation
        const session = await getSession();

        if (!session) {
            return json("Please log in first.", 401);
        }

        // Admin Authorization
        if (session.account.role !== "ADMIN") {
            return json("Administrator access required.", 403);
        }

        // Fetch Patient Details
        const response = await backend.get(`/patients/${patientId}`, {
            headers: {
                Authorization: `Bearer ${session.token}`
            }
        });

        if (response.data?.patientid !== patientId) {
            return json("Invalid patient profile response.", 502);
        }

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
                            : "Unable to load patient details.",
                    status
                );
            }
        }

        return json("Unable to load patient details.", 502);
    }
}