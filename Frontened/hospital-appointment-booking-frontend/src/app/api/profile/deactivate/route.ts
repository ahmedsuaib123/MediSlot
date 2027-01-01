import axios from "axios";
import { NextRequest, NextResponse } from "next/server";
import { backend } from "@/services/session";
import type { AuthMeResponse } from "@/types/auth";

function json(data: unknown, status: number = 200) {
    return NextResponse.json(data, {
        status,
        headers: {
            "Cache-Control": "private, no-store"
        }
    });
}

export async function PATCH(request: NextRequest) {
    if (request.headers.get("origin") !== request.nextUrl.origin) {
        return json({ message: "Invalid request origin." }, 403);
    }

    const token = request.cookies.get("medislot_session")?.value;

    if (!token) {
        return json({ message: "Please log in first." }, 401);
    }

    const headers = {
        Authorization: `Bearer ${token}`
    };

    try {
        const response = await backend.get<AuthMeResponse>(
            "/auth/me",
            { headers }
        );

        const account = response.data.account;

        // Patient Self-Deactivation Only
        if (account.role !== "PATIENT") {
            return json({
                message: "Only patients can deactivate their own accounts."
            }, 403);
        }

        if (!account.isActive) {
            return json({
                message: "Your account is already inactive."
            }, 409);
        }

        await backend.patch(
            `/users/${account.userid}/deactivate`,
            {},
            {
                headers,
                timeout: 30000
            }
        );

        const result = json({
            message: "Account deactivated successfully."
        });

        // Clear Session Cookie
        result.cookies.set("medislot_session", "", {
            httpOnly: true,
            secure: process.env.NODE_ENV === "production",
            sameSite: "lax",
            path: "/",
            maxAge: 0
        });

        return result;
    } catch (error) {
        if (axios.isAxiosError(error)) {
            const status = error.response?.status;
            const message = error.response?.data?.message;

            if (status && status >= 400 && status < 500) {
                return json({
                    message:
                        typeof message === "string" || Array.isArray(message)
                            ? message
                            : "Unable to deactivate account."
                }, status);
            }
        }

        return json({
            message: "Unable to confirm account deactivation. Refresh the page before trying again."
        }, 502);
    }
}