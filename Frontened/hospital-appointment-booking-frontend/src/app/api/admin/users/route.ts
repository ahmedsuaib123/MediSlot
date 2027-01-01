import axios from "axios";
import { NextRequest, NextResponse } from "next/server";
import type { AuthMeResponse } from "@/types/auth";

type Action = "activate" | "deactivate" | "delete";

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

async function handle(request: NextRequest, deletion: boolean) {
    // Validate request origin
    if (request.headers.get("origin") !== request.nextUrl.origin) {
        return json("Invalid request origin.", 403);
    }

    // Get authentication token
    const token = request.cookies.get("medislot_session")?.value;

    if (!token) {
        return json("Please log in first.", 401);
    }

    // Read request body
    let body;

    try {
        body = await request.json();

        if (!body || typeof body !== "object" || Array.isArray(body)) {
            return json("Invalid request body.", 400);
        }
    } catch {
        return json("Invalid request body.", 400);
    }

    const id = body.id;
    const action: Action = deletion ? "delete" : body.action;

    // Validate user ID and action
    if (
        !Number.isSafeInteger(id) ||
        id < 1 ||
        (!deletion && !["activate", "deactivate"].includes(action))
    ) {
        return json("Invalid user or action.", 400);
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
        // Verify admin authorization
        const { data: me } = await backend.get<AuthMeResponse>(
            "/auth/me"
        );

        if (me.account.role !== "ADMIN") {
            return json("Administrator access required.", 403);
        }

        // Protect own account
        if (me.account.userid === id) {
            return json(
                "You cannot change your own account status or delete your account.",
                403
            );
        }

        // Permanent deletion or anonymization
        if (deletion) {
            const { data: result } = await backend.delete<{
                message: string;
                data: {
                    userid: number;
                    permanentlyDeleted?: boolean;
                    anonymized?: boolean;
                };
            }>(`/users/${id}`);

            if (
                result.data?.userid !== id ||
                (
                    result.data?.permanentlyDeleted !== true &&
                    result.data?.anonymized !== true
                )
            ) {
                return json(
                    "Result could not be confirmed. Refresh before retrying.",
                    502
                );
            }

            return json(
                result.data.anonymized
                    ? "Account anonymized successfully. Historical records have been preserved."
                    : "Account permanently deleted."
            );
        }

        // Existing activate/deactivate functionality
        const { data: result } = await backend.patch<{
            data: {
                userid: number;
                isActive: boolean;
            };
        }>(`/users/${id}/${action}`);

        if (
            result.data?.userid !== id ||
            result.data.isActive !== (action === "activate")
        ) {
            return json(
                "Result could not be confirmed. Refresh before retrying.",
                502
            );
        }

        return json(
            action === "activate"
                ? "Account activated."
                : "Account deactivated."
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
                            : "Account operation failed.",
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

export async function PATCH(request: NextRequest) {
    return handle(request, false);
}

export async function DELETE(request: NextRequest) {
    return handle(request, true);
}