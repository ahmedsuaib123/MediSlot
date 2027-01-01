import "server-only";

import { backend } from "@/services/session";

import type {
    PatientAppointment
} from "@/types/appointment";


export async function getPatientAppointments(
    token: string
) {

    const response = await backend.get<PatientAppointment[]>(

        "/appointments/my",

        {
            headers: {
                Authorization: `Bearer ${token}`
            }
        }
    );

    if (!Array.isArray(response.data)) {

        throw new Error("Invalid appointment response.");
    }

    return response.data;
}