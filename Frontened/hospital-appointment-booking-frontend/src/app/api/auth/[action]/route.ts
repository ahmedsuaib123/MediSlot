import axios from "axios";
import { NextRequest, NextResponse } from "next/server";

import type { AuthMeResponse } from "@/types/auth";

const COOKIE_NAME = "medislot_session";

const backend = axios.create({
    baseURL: process.env.API_URL || "http://localhost:3000",
    timeout: 30000,
    maxRedirects: 0
});

const allowedActions = [
    "register",
    "register-doctor",
    "verify-email",
    "resend-otp",
    "forgot-password",
    "reset-password"
];

type RouteParams = {
    params: Promise<{ action: string }>;
};


function jsonResponse(data: unknown, status = 200) {

    return NextResponse.json(data, {
        status,
        headers: {
            "Cache-Control": "no-store"
        }
    });
}


// Check Same-Origin Requests
function isSameOrigin(request: NextRequest) {

    const origin = request.headers.get("origin");
    const host = request.headers.get("host");

    if (!origin || !host) {
        return false;
    }

    try {

        const url = new URL(origin);

        return (
            url.host === host &&
            url.protocol === request.nextUrl.protocol
        );

    } catch {

        return false;

    }
}


// Read JWT Expiration for Cookie Lifetime
function getTokenLifetime(token: string): number | undefined {

    try {

        const payload = JSON.parse(
            Buffer.from(
                token.split(".")[1],
                "base64url"
            ).toString("utf8")
        );

        if (typeof payload.exp !== "number") {
            return undefined;
        }

        const seconds = Math.floor(
            payload.exp - Date.now() / 1000
        );

        return seconds > 0 ? seconds : undefined;

    } catch {

        return undefined;

    }
}


// Delete Session Cookie
function clearSession(response: NextResponse) {

    response.cookies.set(COOKIE_NAME, "", {
        httpOnly: true,
        sameSite: "lax",
        secure: process.env.NODE_ENV === "production",
        path: "/",
        maxAge: 0
    });

}


// Backend Error Handling
function handleBackendError(error: unknown) {

    if (axios.isAxiosError(error)) {

        const status = error.response?.status;

        if (status && status >= 400 && status < 500) {

            const message = error.response?.data?.message;

            return jsonResponse(
                {
                    message:
                        typeof message === "string" ||
                        Array.isArray(message)
                            ? message
                            : "Request failed."
                },
                status
            );

        }

        return jsonResponse(
            { message: "Backend service is unavailable." },
            502
        );
    }

    return jsonResponse(
        { message: "Internal server error." },
        500
    );
}


// POST Requests
export async function POST(
    request: NextRequest,
    { params }: RouteParams
) {

    const { action } = await params;


    // Reject unexpected cross-origin requests
    if (!isSameOrigin(request)) {

        return jsonResponse(
            { message: "Invalid request origin." },
            403
        );
    }


    // Logout
    if (action === "logout") {

        const response = jsonResponse({
            message: "Logged out successfully."
        });

        clearSession(response);

        return response;
    }


    if (
        action !== "login" &&
        !allowedActions.includes(action)
    ) {

        return jsonResponse(
            { message: "Endpoint not found." },
            404
        );
    }


    let body: Record<string, unknown>;

    try {

        const value = await request.json();

        if (
            !value ||
            typeof value !== "object" ||
            Array.isArray(value)
        ) {

            return jsonResponse(
                { message: "Invalid request body." },
                400
            );
        }

        body = value;

    } catch {

        return jsonResponse(
            { message: "Invalid JSON body." },
            400
        );
    }


    try {

        // Login Request
        if (action === "login") {

            const loginResponse = await backend.post<{
                accessToken: string;
            }>("/auth/login", {

                email: body.email,
                password: body.password

            });

            const token = loginResponse.data.accessToken;

            if (!token || typeof token !== "string") {

                return jsonResponse(
                    { message: "Invalid authentication response." },
                    502
                );
            }


            // Get Verified Account from Backend
            const meResponse = await backend.get<AuthMeResponse>(
                "/auth/me",
                {
                    headers: {
                        Authorization: `Bearer ${token}`
                    }
                }
            );

            if (!meResponse.data.account) {

                return jsonResponse(
                    { message: "Account information is unavailable." },
                    502
                );
            }


            const response = jsonResponse({
                account: meResponse.data.account
            });


            // Store JWT in HttpOnly Cookie
            response.cookies.set(COOKIE_NAME, token, {
                httpOnly: true,
                secure: process.env.NODE_ENV === "production",
                sameSite: "lax",
                path: "/",

                ...(body.rememberMe === true
                    ? { maxAge: getTokenLifetime(token) }
                    : {})
            });

            return response;

        }


        // Registration, OTP and Password Reset
        const endpoint = action === "register-doctor"
            ? "/auth/register/doctor"
            : `/auth/${action}`;

        const backendResponse = await backend.post(
            endpoint,
            body
        );

        const response = jsonResponse(
            backendResponse.data,
            backendResponse.status
        );


        // Clear old session after password reset
        if (action === "reset-password") {

            clearSession(response);

        }

        return response;

    } catch (error) {

        return handleBackendError(error);

    }
}


// GET Current Account
export async function GET(
    request: NextRequest,
    { params }: RouteParams
) {

    const { action } = await params;

    if (action !== "me") {

        return jsonResponse(
            { message: "Endpoint not found." },
            404
        );
    }

    const token = request.cookies.get(COOKIE_NAME)?.value;

    if (!token) {

        return jsonResponse(
            { message: "Please log in first." },
            401
        );
    }


    try {

        const response = await backend.get<AuthMeResponse>(
            "/auth/me",
            {
                headers: {
                    Authorization: `Bearer ${token}`
                }
            }
        );

        return jsonResponse(response.data);

    } catch (error) {

        const response = handleBackendError(error);

        if (response.status === 401) {

            clearSession(response);

        }

        return response;
    }
}