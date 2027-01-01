import axios from "axios";
import { NextRequest, NextResponse } from "next/server";
import { backend, getSession } from "@/services/session";
import { adminUserUpdateSchema } from "@/validations/admin-user.schema";

type RouteProps = {
    params: Promise<{ id: string }>;
};

const headers = {
    "Cache-Control": "private, no-store"
};

function json(message: string, status = 200) {
    return NextResponse.json({ message }, { status, headers });
}

async function handle(request: NextRequest, { params }: RouteProps) {
    const { id } = await params;
    const userId = Number(id);

    // Validate User ID
    if (
        !/^[1-9]\d*$/.test(id) ||
        !Number.isSafeInteger(userId) ||
        userId > 2147483647
    ) {
        return json("Invalid user ID.", 400);
    }

    // Validate Request Origin
    if (
        request.method === "PATCH" &&
        request.headers.get("origin") !== request.nextUrl.origin
    ) {
        return json("Invalid request origin.", 403);
    }

    try {
        // Authentication
        const session = await getSession();

        if (!session) {
            return json("Please log in first.", 401);
        }

        // Admin Authorization
        if (session.account.role !== "ADMIN") {
            return json("Administrator access required.", 403);
        }

        const config = {
            headers: {
                Authorization: `Bearer ${session.token}`
            }
        };

        // GET User Details
        if (request.method === "GET") {
            const response = await backend.get(`/users/${userId}`, config);

            if (response.data?.userid !== userId) {
                return json("Invalid user details response.", 502);
            }

            return NextResponse.json(response.data, { headers });
        }

        // PATCH Contact Number
        if (request.method === "PATCH") {
            let body: unknown;

            try {
                body = await request.json();
            } catch {
                return json("Invalid request body.", 400);
            }

            // Prevent Full Name Modification
            if (
                body &&
                typeof body === "object" &&
                Object.prototype.hasOwnProperty.call(body, "fullname")
            ) {
                return json("Full name cannot be changed.", 403);
            }

            // Zod Validation
            const validation = adminUserUpdateSchema.safeParse(body);

            if (!validation.success) {
                return json(validation.error.issues[0].message, 400);
            }

            // Get Existing User
            const existing = await backend.get(`/users/${userId}`, config);

            if (existing.data?.userid !== userId) {
                return json("Invalid user details response.", 502);
            }

            // Protect Administrator Account
            if (
                existing.data.role === "ADMIN" ||
                session.account.userid === userId
            ) {
                return json("Administrator profile cannot be modified.", 403);
            }

            // Protect Anonymized Accounts
            if (
                existing.data.email ===
                `deleted-user-${userId}@anonymized.invalid`
            ) {
                return json("Anonymized accounts cannot be edited.", 403);
            }

            // Update Contact Number Only
            const response = await backend.patch(
                `/users/${userId}`,
                {
                    contact: validation.data.contact
                },
                config
            );

            if (
                response.data?.data?.userid !== userId ||
                response.data.data.contact !== validation.data.contact
            ) {
                return json(
                    "Update could not be confirmed. Refresh before retrying.",
                    502
                );
            }

            return json("Contact number updated successfully.");
        }

        return json("Method not allowed.", 405);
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
                            : "Request failed.",
                    status
                );
            }
        }

        return json("Unable to complete user request.", 502);
    }
}

export async function GET(request: NextRequest, props: RouteProps) {
    return handle(request, props);
}

export async function PATCH(request: NextRequest, props: RouteProps) {
    return handle(request, props);
}