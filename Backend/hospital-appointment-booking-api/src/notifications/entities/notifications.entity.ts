import { Entity, PrimaryGeneratedColumn, Column, ManyToOne, JoinColumn, CreateDateColumn, Index } from 'typeorm';
import { Users } from '../../users/entities/users.entity.js';

export enum NotificationType {
    PATIENT_REGISTERED = 'PATIENT_REGISTERED',
    DOCTOR_REGISTERED = 'DOCTOR_REGISTERED',
    EMAIL_VERIFIED = 'EMAIL_VERIFIED',
    DOCTOR_APPROVAL_REQUEST = 'DOCTOR_APPROVAL_REQUEST',
    DOCTOR_APPROVED = 'DOCTOR_APPROVED',
    DOCTOR_REJECTED = 'DOCTOR_REJECTED',
    DOCTOR_PROFILE_APPROVAL_REQUEST = 'DOCTOR_PROFILE_APPROVAL_REQUEST',
    ACCOUNT_ACTIVATED = 'ACCOUNT_ACTIVATED',
    ACCOUNT_DEACTIVATED = 'ACCOUNT_DEACTIVATED',
    APPOINTMENT_BOOKED = 'APPOINTMENT_BOOKED',
    APPOINTMENT_CANCELLED = 'APPOINTMENT_CANCELLED',
    APPOINTMENT_COMPLETED = 'APPOINTMENT_COMPLETED',
    APPOINTMENT_NO_SHOW = 'APPOINTMENT_NO_SHOW',
    APPOINTMENT_RESCHEDULED = 'APPOINTMENT_RESCHEDULED',
    APPOINTMENT_REMINDER_24H = 'APPOINTMENT_REMINDER_24H',
    APPOINTMENT_REMINDER_1H = 'APPOINTMENT_REMINDER_1H',
    DAILY_APPOINTMENT_SUMMARY = 'DAILY_APPOINTMENT_SUMMARY',
    SLOTS_UNAVAILABLE = 'SLOTS_UNAVAILABLE',
    PASSWORD_CHANGED = 'PASSWORD_CHANGED',
    SECURITY_ALERT = 'SECURITY_ALERT',
}

export enum NotificationPriority {
    NORMAL = 'NORMAL',
    IMPORTANT = 'IMPORTANT',
    ACTION_REQUIRED = 'ACTION_REQUIRED',
    REMINDER = 'REMINDER',
    SECURITY = 'SECURITY',
    HIGH = 'HIGH',
}

@Entity('notifications')
@Index(['recipientId', 'isRead'])
@Index(['recipientId', 'createdAt'])
export class Notifications {
    @PrimaryGeneratedColumn({ name: 'notification_id' })
    notificationId: number;

    @Column({ name: 'recipient_id', type: 'int' })
    recipientId: number;

    @ManyToOne(() => Users, { nullable: false, onDelete: 'CASCADE' })
    @JoinColumn({ name: 'recipient_id', referencedColumnName: 'userid' })
    recipient: Users;

    @Column({ type: 'enum', enum: NotificationType })
    type: NotificationType;

    @Column({ type: 'varchar', length: 150 })
    title: string;

    @Column({ type: 'text' })
    message: string;

    @Column({ type: 'enum', enum: NotificationPriority, default: NotificationPriority.NORMAL })
    priority: NotificationPriority;

    @Column({ name: 'is_read', type: 'boolean', default: false })
    isRead: boolean;

    @Column({ name: 'action_url', type: 'varchar', length: 255, nullable: true })
    actionUrl: string | null;

    @Column({ name: 'dedupe_key', type: 'varchar', length: 180, unique: true, nullable: true })
    dedupeKey: string | null;

    @CreateDateColumn({ name: 'created_at', type: 'timestamptz' })
    createdAt: Date;

    @Column({ name: 'read_at', type: 'timestamptz', nullable: true })
    readAt: Date | null;
}