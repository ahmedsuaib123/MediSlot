import { Entity, PrimaryColumn } from 'typeorm';
import { AppointmentStatus } from '../../appointments/entities/appointments.entity.js';

@Entity({
    name: 'medislot_notification_reads',
    schema: 'public',
    synchronize: false,
})
export class NotificationRead {
    @PrimaryColumn({ name: 'user_id', type: 'integer' })
    userId: number;

    @PrimaryColumn({ name: 'appointment_id', type: 'integer' })
    appointmentId: number;

    @PrimaryColumn({ type: 'text' })
    status: AppointmentStatus;
}