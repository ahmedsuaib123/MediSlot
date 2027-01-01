import axios from "axios";
import type {
    Appointment,
    BookAppointmentData
} from "@/types/appointment";

// Book Appointment
export async function bookAppointment(data: BookAppointmentData) {
    const response = await axios.post<Appointment>(
        "/api/appointments",
        data,
        { timeout: 65000 }
    );

    return response.data;
}

// Get Appointment Details
export async function getAppointmentById(
    id: number,
    signal?: AbortSignal
): Promise<Appointment> {
    const response = await axios.get<Appointment>(
        `/api/appointments/${id}`,
        {
            timeout: 20000,
            signal
        }
    );

    return response.data;
}

// Cancel Appointment
export async function cancelAppointment(id: number) {
    const response = await axios.patch<Appointment>(
        `/api/appointments/${id}/cancel`,
        {},
        { timeout: 65000 }
    );

    return response.data;
}