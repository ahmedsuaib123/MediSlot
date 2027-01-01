import { NextRequest, NextResponse } from "next/server";

export async function GET(request: NextRequest) {
    const headers = {
        "Cache-Control": "private, no-store"
    };

    const token = request.cookies.get("medislot_session")?.value;

    if (!token) {
        return NextResponse.json(
            { message: "Please log in first." },
            { status: 401, headers }
        );
    }

    try {
        const api = process.env.API_URL || "http://localhost:3000";

        const response = await fetch(
            api.replace(/\/$/, "") + "/analytics/dashboard",
            {
                headers: {
                    Authorization: `Bearer ${token}`
                },
                cache: "no-store",
                redirect: "error",
                signal: AbortSignal.timeout(15000)
            }
        );

        if (!response.ok) {
            return NextResponse.json(
                { message: "Unable to load analytics." },
                { status: response.status, headers }
            );
        }

        return NextResponse.json(
            await response.json(),
            { headers }
        );

    } catch {
        return NextResponse.json(
            { message: "Unable to connect to the backend." },
            { status: 502, headers }
        );
    }
}