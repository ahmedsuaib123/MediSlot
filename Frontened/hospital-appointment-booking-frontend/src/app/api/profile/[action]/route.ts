import { NextRequest, NextResponse } from "next/server";
import type { ProfileResponse } from "@/types/profile";

type RouteProps = {
    params: Promise<{ action: string }>;
};

const imageTypes = ["image/jpeg", "image/png", "image/webp"];
const maxImageSize = 2 * 1024 * 1024;
const phonePattern = /^(?:\+8801|8801|01)[3-9]\d{8}$/;
const picturePath = "/users/me/profile-picture";
const privateHeaders = { "Cache-Control": "private, no-store" };

function json(message: string, status = 200) {
    return NextResponse.json({ message }, {
        status,
        headers: privateHeaders
    });
}

async function handle(request: NextRequest, { params }: RouteProps) {
    const { action } = await params;
    const method = request.method;

    if (method !== "GET" && request.headers.get("origin") !== request.nextUrl.origin) {
        return json("Invalid request origin.", 403);
    }

    const token = request.cookies.get("medislot_session")?.value;
    if (!token) return json("Please log in first.", 401);

    const apiUrl = (process.env.API_URL || "http://localhost:3000").replace(/\/$/, "");

    async function backend(path: string, options: RequestInit = {}) {
        const headers = new Headers(options.headers);
        headers.set("Authorization", `Bearer ${token}`);

        return fetch(`${apiUrl}${path}`, {
            ...options,
            headers,
            cache: "no-store",
            redirect: "error",
            signal: AbortSignal.timeout(15000)
        });
    }

    async function backendError(response: Response) {
        if (response.status >= 400 && response.status < 500) {
            const data = await response.json().catch(() => null);
            const message = data?.message;

            return json(
                Array.isArray(message) ? message.join(" ") :
                typeof message === "string" ? message : "Profile request failed.",
                response.status
            );
        }

        return json("Unable to confirm the profile request. Refresh before retrying.", 502);
    }

    try {
        // Get Profile Picture
        if (action === "picture" && method === "GET") {
            const response = await backend(picturePath);
            if (!response.ok) return backendError(response);

            const contentType = (response.headers.get("content-type") || "")
                .split(";")[0].trim().toLowerCase();

            if (!imageTypes.includes(contentType)) {
                return json("Invalid image response.", 502);
            }

            return new Response(response.body, {
                headers: {
                    ...privateHeaders,
                    "Content-Type": contentType,
                    "X-Content-Type-Options": "nosniff"
                }
            });
        }

        // Upload or Replace Profile Picture
        if (action === "picture" && method === "POST") {
            let form: FormData;

            try {
                form = await request.formData();
            } catch {
                return json("Invalid image upload.", 400);
            }

            const file = form.get("file");

            if (!(file instanceof File) || !file.size || !imageTypes.includes(file.type)) {
                return json("Choose a valid JPG, PNG or WebP image.", 400);
            }

            if (file.size > maxImageSize) {
                return json("Image size cannot exceed 2 MB.", 413);
            }

            const upload = new FormData();
            upload.append("file", file);

            const response = await backend(picturePath, {
                method: "POST",
                body: upload
            });

            if (!response.ok) return backendError(response);
            return json("Profile picture uploaded successfully.");
        }

        // Delete Profile Picture
        if (action === "picture" && method === "DELETE") {
            const response = await backend(picturePath, {
                method: "DELETE"
            });

            if (!response.ok) return backendError(response);
            return json("Profile picture deleted successfully.");
        }

        // Update Profile Information
        if (method === "PATCH" && (action === "account" || action === "patient")) {
            let body: unknown;

            try {
                body = await request.json();
            } catch {
                return json("Invalid request body.", 400);
            }

            if (!body || typeof body !== "object" || Array.isArray(body)) {
                return json("Invalid request body.", 400);
            }

            const meResponse = await backend("/auth/me");

            if (!meResponse.ok) return backendError(meResponse);

            const me: ProfileResponse = await meResponse.json();
            const values = body as Record<string, unknown>;

            // Update Personal Information
            if (action === "account") {
                if (Object.prototype.hasOwnProperty.call(values, "fullname")) {
                    return json("Full name cannot be changed.", 403);
                }

                if (Object.keys(values).some(key => key !== "contact")) {
                    return json("Only the contact number can be updated.", 400);
                }

                const { contact } = values;

                if (
                    typeof contact !== "string" ||
                    !phonePattern.test(contact.trim())
                ) {
                    return json("Enter a valid Bangladesh phone number.", 400);
                }

                const response = await backend(`/users/${me.account.userid}`, {
                    method: "PATCH",
                    headers: { "Content-Type": "application/json" },
                    body: JSON.stringify({
                        contact: contact.trim()
                    })
                });

                if (!response.ok) return backendError(response);
                return json("Personal information updated successfully.");
            }

            // Verify Patient Role
            if (me.account.role !== "PATIENT" || !me.profile ||
                !("patientid" in me.profile)) {
                return json("Patient access required.", 403);
            }

            // Update Patient Information
            const { address, emergencyContact } = values;

            if (typeof address !== "string" || address.trim().length > 1000 ||
                typeof emergencyContact !== "string" ||
                (emergencyContact.trim() && !phonePattern.test(emergencyContact.trim()))) {
                return json("Enter a valid address and emergency contact.", 400);
            }

            const response = await backend(`/patients/${me.profile.patientid}`, {
                method: "PATCH",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({
                    address: address.trim(),
                    emergencyContact: emergencyContact.trim()
                })
            });

            if (!response.ok) return backendError(response);
            return json("Patient information updated successfully.");
        }

        return json("Profile operation not found.", 404);
    } catch {
        return json("Unable to confirm the profile request. Refresh before retrying.", 502);
    }
}

export async function GET(request: NextRequest, props: RouteProps) {
    return handle(request, props);
}

export async function POST(request: NextRequest, props: RouteProps) {
    return handle(request, props);
}

export async function PATCH(request: NextRequest, props: RouteProps) {
    return handle(request, props);
}

export async function DELETE(request: NextRequest, props: RouteProps) {
    return handle(request, props);
}