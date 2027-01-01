import axios from "axios";

export type AppointmentAction =
    | "complete"
    | "no-show"
    | "cancel";

export async function updateDoctorAppointment(
    id: number,
    action: AppointmentAction
) {

    const response = await axios.patch<{
        message: string;
    }>(

        "/api/doctor/appointments",

        {
            id,
            action
        },

        {
            timeout: 130000
        }

    );

    return response.data;

}