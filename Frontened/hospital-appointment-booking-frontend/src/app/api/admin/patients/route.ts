import axios from "axios";
import { NextRequest, NextResponse } from "next/server";
import type { AuthMeResponse } from "@/types/auth";

function json(message: string, status = 200) {
    return NextResponse.json({ message }, {
        status,
        headers: { "Cache-Control": "private, no-store" }
    });
}
export async function PATCH(request: NextRequest) {
    if (request.headers.get("origin") !== request.nextUrl.origin) {
        return json("Invalid request origin.", 403);
    }
    const token = request.cookies.get("medislot_session")?.value;
    if (!token) return json("Please log in first.", 401);
    let body;
    try {
        body = await request.json();
    } catch {
        return json("Invalid request body.", 400);
    }
    if (!body || typeof body !== "object" || Array.isArray(body)) {
        return json("Invalid request body.", 400);
    }
    const { id, address, emergencyContact } = body;
    if (!Number.isSafeInteger(id) || id < 1 ||
        typeof address !== "string" || address.length > 1000 ||
        typeof emergencyContact !== "string" || emergencyContact.length > 20) {
        return json("Invalid patient information.", 400);
    }
    const backend = axios.create({
        baseURL: process.env.API_URL || "http://localhost:3000",
        headers: { Authorization: `Bearer ${token}` },
        timeout: 15000,
        maxRedirects: 0
    });
    try {
        const { data: me } = await backend.get<AuthMeResponse>("/auth/me");
        if (me.account.role !== "ADMIN") {
            return json("Administrator access required.", 403);
        }
        const { data } = await backend.patch(`/patients/${id}`, {
            address: address.trim(),
            emergencyContact: emergencyContact.trim()
        });
        if (data.patientid !== id) {
            return json("Update could not be confirmed. Refresh before retrying.", 502);
        }
        return json("Patient profile updated.");
    } catch (error) {
        if (axios.isAxiosError(error)) {
            const status = error.response?.status;
            const message = error.response?.data?.message;
            if (status && status >= 400 && status < 500) {
                return json(
                    Array.isArray(message) ? message.join(" ") :
                    typeof message === "string" ? message : "Update failed.",
                    status
                );
            }
        }
        return json("Update could not be confirmed. Refresh before retrying.", 502);
    }
}