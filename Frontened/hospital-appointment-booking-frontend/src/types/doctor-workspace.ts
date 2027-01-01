import type { Appointment } from "@/types/appointment";

export type DoctorView =
    | "dashboard"
    | "appointments"
    | "availability";

export type WorkspaceSlot = {

    id: number;

    date: string;

    startTime: string;

    endTime: string;

    startAt: number;

    status: "AVAILABLE" | "BOOKED";

};

export type DoctorAppointment = Appointment & {

    patientName: string;

    date: string;

    startTime: string;

    endTime: string;

    startAt: number;

};

export type DoctorWorkspaceData = {

    name: string;

    specialization: string;

    slots: WorkspaceSlot[];

    appointments: DoctorAppointment[];

};