import axios from "axios";
import { NextRequest, NextResponse } from "next/server";
import { backend, getSession } from "@/services/session";
import {
    adminPatientCreateSchema
} from "@/validations/admin-patient.schema";

const headers = {
    "Cache-Control": "private, no-store"
};

function json(message: string, status = 200) {
    return NextResponse.json(
        { message },
        { status, headers }
    );
}

export async function POST(request: NextRequest) {
    // Validate Request Origin
    if (request.headers.get("origin") !== request.nextUrl.origin) {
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

        let body: unknown;

        try {
            body = await request.json();
        } catch {
            return json("Invalid request body.", 400);
        }

        // Zod Validation
        const validation = adminPatientCreateSchema.safeParse(body);

        if (!validation.success) {
            return json(
                validation.error.issues[0].message,
                400
            );
        }

        const values = validation.data;

        // Create Patient Account
        const { data } = await backend.post<{
            message: string;
            data: {
                user: {
                    userid: number;
                    email: string;
                    role: string;
                };
                patient: {
                    patientid: number;
                } | null;
            };
        }>(
            "/users",
            {
                fullname: values.fullName,
                email: values.email.toLowerCase(),
                contact: values.contact,
                password: values.password,
                age: Number(values.age),
                gender: values.gender,
                bloodgroup: values.bloodGroup,
                address: values.address,
                emergencyContact: values.emergencyContact,
                role: "PATIENT"
            },
            {
                headers: {
                    Authorization: `Bearer ${session.token}`
                },
                timeout: 60000
            }
        );

        // Confirm Account and Patient Profile Creation
        if (
            !Number.isSafeInteger(data.data?.user?.userid) ||
            data.data.user.userid < 1 ||
            data.data.user.role !== "PATIENT" ||
            data.data.user.email !== values.email.toLowerCase() ||
            !Number.isSafeInteger(data.data?.patient?.patientid) ||
            !data.data.patient ||
            data.data.patient.patientid < 1
        ) {
            return json(
                "Patient creation could not be confirmed. Refresh the patient list before retrying.",
                502
            );
        }

        return NextResponse.json(
            {
                message: "Patient account created successfully.",
                data: {
                    userid: data.data.user.userid,
                    patientid: data.data.patient.patientid
                }
            },
            {
                status: 201,
                headers
            }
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
                            : "Patient creation failed.",
                    status
                );
            }
        }

        return json(
            "Patient creation could not be confirmed. Refresh the patient list before retrying.",
            502
        );
    }
}