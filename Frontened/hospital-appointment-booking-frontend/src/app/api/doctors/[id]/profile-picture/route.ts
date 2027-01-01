import { NextResponse } from "next/server";

type RouteProps = {
    params: Promise<{ id: string }>;
};

const imageTypes = ["image/jpeg", "image/png", "image/webp"];

function json(message: string, status: number) {
    return NextResponse.json(
        { message },
        {
            status,
            headers: {
                "Cache-Control": "no-store"
            }
        }
    );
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

    const apiUrl = (
        process.env.API_URL || "http://localhost:3000"
    ).replace(/\/+$/, "");

    try {
        // Fetch Public Doctor Profile Picture
        const response = await fetch(
            `${apiUrl}/doctors/${doctorId}/profile-picture`,
            {
                method: "GET",
                cache: "no-store",
                redirect: "error",
                signal: AbortSignal.timeout(15000)
            }
        );

        if (response.status === 404) {
            return json("Profile picture not found.", 404);
        }

        if (!response.ok) {
            return json("Unable to load profile picture.", 502);
        }

        const contentType = (
            response.headers.get("content-type") || ""
        ).split(";")[0].trim().toLowerCase();

        // Validate Image Response
        if (!imageTypes.includes(contentType) || !response.body) {
            return json("Invalid image response.", 502);
        }

        return new Response(response.body, {
            status: 200,
            headers: {
                "Content-Type": contentType,
                "Cache-Control": "no-store",
                "X-Content-Type-Options": "nosniff"
            }
        });
    } catch {
        return json("Unable to load profile picture.", 502);
    }
}