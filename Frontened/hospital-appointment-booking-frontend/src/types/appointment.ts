export type BookAppointmentData = {
    slotId: number;
    reason: string;
};

export type Appointment = {
    id: number;
    patientId: number;
    slotId: number;
    reason: string;
    consultationFee: string;

    status:
        | "BOOKED"
        | "COMPLETED"
        | "CANCELLED"
        | "NO_SHOW";

    bookedAt: string;
    cancelledAt: string | null;
};

export type PatientAppointment = Appointment & {
    doctorId: number;
    doctorName: string;
    specialization: string;
    slotDate: string;
    startTime: string;
    endTime: string;
};