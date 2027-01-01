import "server-only";

import axios from "axios";

import type { AuthMeResponse } from "@/types/auth";
import type { Appointment } from "@/types/appointment";
import type { DoctorSlot } from "@/types/doctor";

import type {
    DoctorWorkspaceData,
    WorkspaceSlot
} from "@/types/doctor-workspace";

const backend = axios.create({

    baseURL:
        process.env.API_URL ||
        "http://localhost:3000",

    timeout: 15000,

    maxRedirects: 0

});

type DoctorMe = AuthMeResponse & {

    profile: {

        doctorid: number;

        specialization: string;

    } | null;

};

export async function getDoctorWorkspace(
    token: string
): Promise<DoctorWorkspaceData | null> {

    const headers = {

        Authorization: `Bearer ${token}`

    };

    const { data: me } =
        await backend.get<DoctorMe>(
            "/auth/me",
            { headers }
        );

    if (me.account.role !== "DOCTOR") {

        return null;

    }

    if (
        !me.profile ||
        !Number.isInteger(me.profile.doctorid)
    ) {

        throw new Error(
            "Doctor profile not found."
        );

    }

    const doctorId = me.profile.doctorid;

    // Fetch Appointments and Slots

    const [
        scheduleResponse,
        slotResponse
    ] = await Promise.all([

        backend.get<
            (Appointment & {
                patientName: string
            })[]
        >(
            "/appointments/schedule",
            { headers }
        ),

        backend.get<DoctorSlot[] | string>(
            "/slots"
        )

    ]);

    if (!Array.isArray(scheduleResponse.data)) {

        throw new Error(
            "Invalid appointment response."
        );

    }

    const allSlots =

        slotResponse.data === "No Slots Found"

            ? []

            : slotResponse.data;

    if (!Array.isArray(allSlots)) {

        throw new Error(
            "Invalid slot response."
        );

    }

    // Format Doctor Slots

    const slots: WorkspaceSlot[] = allSlots

        .filter(
            slot =>
                Number(slot.doctorid) === doctorId
        )

        .map(slot => {

            const date = String(slot.slotDate)
                .trim()
                .slice(0, 10);

            const startTime = String(slot.start_time)
                .trim()
                .slice(0, 8);

            const endTime = String(slot.end_time)
                .trim()
                .slice(0, 8);

            const startAt = Date.parse(
                `${date}T${startTime}+06:00`
            );

            const endAt = Date.parse(
                `${date}T${endTime}+06:00`
            );

            if (
                !Number.isFinite(startAt) ||
                !Number.isFinite(endAt)
            ) {

                throw new Error(
                    "Invalid slot date or time."
                );

            }

            return {

                id: Number(slot.slotid),

                date,

                startTime,

                endTime,

                startAt,

                status: slot.status

            };

        })

        .sort(
            (a, b) => a.startAt - b.startAt
        );

    // Format Doctor Appointments

    const appointments =
        scheduleResponse.data

            .map(appointment => {

                const slot = slots.find(
                    s =>
                        s.id === Number(
                            appointment.slotId
                        )
                );

                if (!slot) {

                    throw new Error(
                        "Appointment slot not found."
                    );

                }

                return {

                    ...appointment,

                    date: slot.date,

                    startTime: slot.startTime,

                    endTime: slot.endTime,

                    startAt: slot.startAt

                };

            })

            .sort(
                (a, b) => a.startAt - b.startAt
            );

    // Return Doctor Workspace Data

    return {
        name: me.account.fullname,
        specialization:
            me.profile.specialization,

        slots,appointments
    };

}