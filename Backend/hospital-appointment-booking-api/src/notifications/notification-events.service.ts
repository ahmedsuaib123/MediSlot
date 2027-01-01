import { Injectable, Logger } from '@nestjs/common';
import { Cron } from '@nestjs/schedule';
import { Between, DataSource } from 'typeorm';
import type {
    EntityManager,
    EntitySubscriberInterface,
    InsertEvent,
    UpdateEvent,
} from 'typeorm';
import { Users, UserRole } from '../users/entities/users.entity.js';
import { Appointments, AppointmentStatus } from '../appointments/entities/appointments.entity.js';
import {
    Notifications,
    NotificationType as T,
    NotificationPriority as P,
} from './entities/notifications.entity.js';

type Notice = Pick<
    Notifications,
    'recipientId' | 'type' | 'title' | 'message' | 'priority'
> & {
    actionUrl?: string;
};

// Save Notifications
async function saveNotices(manager: EntityManager, notices: Notice[]) {
    if (!notices.length) return;

    const repo = manager.getRepository(Notifications);
    await repo.save(repo.create(notices));
}

// Get Admin Notifications
async function adminNotices(
    manager: EntityManager,
    notice: Omit<Notice, 'recipientId'>,
) {
    const admins = await manager.getRepository(Users).find({
        where: {
            role: UserRole.ADMIN,
            isActive: true,
            isEmailVerified: true,
        },
        select: { userid: true },
    });

    return admins.map(admin => ({
        ...notice,
        recipientId: admin.userid,
    }));
}

// User Registration and Account Notifications
@Injectable()
export class UserNotificationSubscriber implements EntitySubscriberInterface<Users> {
    constructor(dataSource: DataSource) {
        dataSource.subscribers.push(this);
    }

    listenTo() {
        return Users;
    }

    // Account Registration
    async afterInsert(event: InsertEvent<Users>) {
        const user = event.entity;

        if (!user?.userid || user.role === UserRole.ADMIN) return;

        const doctor = user.role === UserRole.DOCTOR;
        const type = doctor
            ? T.DOCTOR_REGISTERED
            : T.PATIENT_REGISTERED;

        await saveNotices(event.manager, [
            {
                recipientId: user.userid,
                type,
                title: 'Registration successful',
                message: doctor && !user.isActive
                    ? 'Verify your email and wait for admin approval.'
                    : 'Your MediSlot account has been created.',
                priority: P.NORMAL,
                actionUrl: '/profile',
            },
            ...await adminNotices(event.manager, {
                type,
                title: doctor
                    ? 'New doctor registered'
                    : 'New patient registered',
                message: `User #${user.userid} has registered.`,
                priority: P.NORMAL,
                actionUrl: '/admin/users',
            }),
        ]);
    }

    // Account Updates
    async afterUpdate(event: UpdateEvent<Users>) {
        const before = event.databaseEntity;
        const next = event.entity;

        if (!before || !next) return;

        const user = Object.assign(new Users(), before, next);
        const notices: Notice[] = [];

        // Email Verification
        if (!before.isEmailVerified && next.isEmailVerified === true) {
            notices.push({
                recipientId: user.userid,
                type: T.EMAIL_VERIFIED,
                title: 'Email verified',
                message: 'Your email address has been verified successfully.',
                priority: P.NORMAL,
                actionUrl: '/profile',
            });

            // Doctor Approval Request
            if (
                user.role === UserRole.DOCTOR &&
                !user.isActive &&
                !user.deactivatedAt
            ) {
                notices.push(...await adminNotices(event.manager, {
                    type: T.DOCTOR_APPROVAL_REQUEST,
                    title: 'Doctor approval required',
                    message: `Doctor account #${user.userid} is verified and awaiting approval.`,
                    priority: P.ACTION_REQUIRED,
                    actionUrl: '/admin/users',
                }));
            }
        }

        // Account Activation and Deactivation
        if (
            typeof next.isActive === 'boolean' &&
            next.isActive !== before.isActive
        ) {
            const approved =
                user.isActive &&
                user.role === UserRole.DOCTOR &&
                !before.deactivatedAt;

            const type = approved
                ? T.DOCTOR_APPROVED
                : user.isActive
                    ? T.ACCOUNT_ACTIVATED
                    : T.ACCOUNT_DEACTIVATED;

            const title = approved
                ? 'Doctor account approved'
                : user.isActive
                    ? 'Account activated'
                    : 'Account deactivated';

            notices.push({
                recipientId: user.userid,
                type,
                title,
                message: user.isActive
                    ? 'Your account is active. You can now access MediSlot.'
                    : 'Your account has been deactivated.',
                priority: user.isActive ? P.IMPORTANT : P.HIGH,
                actionUrl: '/profile',
            });

            notices.push(...await adminNotices(event.manager, {
                type,
                title,
                message: `Account #${user.userid} status has been updated.`,
                priority: user.isActive ? P.NORMAL : P.IMPORTANT,
                actionUrl: '/admin/users',
            }));
        }

        await saveNotices(event.manager, notices);
    }
}

// Appointment Notification Types
const appointmentTypes = {
    [AppointmentStatus.BOOKED]: T.APPOINTMENT_BOOKED,
    [AppointmentStatus.CANCELLED]: T.APPOINTMENT_CANCELLED,
    [AppointmentStatus.COMPLETED]: T.APPOINTMENT_COMPLETED,
    [AppointmentStatus.NO_SHOW]: T.APPOINTMENT_NO_SHOW,
};

// Appointment Notification Titles
const appointmentTitles = {
    [AppointmentStatus.BOOKED]: 'Appointment booked',
    [AppointmentStatus.CANCELLED]: 'Appointment cancelled',
    [AppointmentStatus.COMPLETED]: 'Appointment completed',
    [AppointmentStatus.NO_SHOW]: 'Appointment marked as no-show',
};

// Appointment Notifications
@Injectable()
export class AppointmentNotificationSubscriber implements EntitySubscriberInterface<Appointments> {
    constructor(dataSource: DataSource) {
        dataSource.subscribers.push(this);
    }

    listenTo() {
        return Appointments;
    }

    // New Appointment
    async afterInsert(event: InsertEvent<Appointments>) {
        if (event.entity?.appointmentid) {
            await this.notify(
                event.manager,
                event.entity.appointmentid,
            );
        }
    }

    // Appointment Status Update
    async afterUpdate(event: UpdateEvent<Appointments>) {
        const before = event.databaseEntity;
        const next = event.entity;

        if (!before || !next?.status || next.status === before.status) {
            return;
        }

        await this.notify(event.manager, before.appointmentid);
    }

    // Notify Appointment Participants and Admin
    private async notify(manager: EntityManager, id: number) {
        const appointment = await manager.getRepository(Appointments).findOne({
            where: { appointmentid: id },
            relations: {
                patient: { user: true },
                slot: { doctor: { user: true } },
            },
        });

        if (!appointment) return;

        const status = appointment.status;

        const notice = {
            type: appointmentTypes[status],
            title: appointmentTitles[status],
            message: `Booking #${id} · ${appointment.slot.slotDate} · ${appointment.slot.start_time.slice(0, 5)}`,
            priority: status === AppointmentStatus.COMPLETED
                ? P.NORMAL
                : P.IMPORTANT,
        };

        await saveNotices(manager, [
            {
                ...notice,
                recipientId: appointment.patient.user.userid,
                actionUrl: '/patient/appointments',
            },
            {
                ...notice,
                recipientId: appointment.slot.doctor.user.userid,
                actionUrl: '/doctor/appointments',
            },
            ...await adminNotices(manager, {
                ...notice,
                actionUrl: '/admin/appointments',
            }),
        ]);
    }
}

// Scheduled Appointment Reminders
@Injectable()
export class NotificationReminderService {
    private readonly logger = new Logger(NotificationReminderService.name);

    constructor(private readonly dataSource: DataSource) {}

    @Cron('*/5 * * * *', {
        timeZone: 'Asia/Dhaka',
        waitForCompletion: true,
    })
    async sendReminders() {
        const now = Date.now();

        const day = (ms: number) =>
            new Date(ms + 6 * 3600000).toISOString().slice(0, 10);

        const appointments = await this.dataSource.getRepository(Appointments).find({
            where: {
                status: AppointmentStatus.BOOKED,
                slot: {
                    slotDate: Between(
                        day(now),
                        day(now + 86400000),
                    ),
                },
            },
            relations: {
                patient: { user: true },
                slot: { doctor: { user: true } },
            },
        });

        const repo = this.dataSource.getRepository(Notifications);

        for (const appointment of appointments) {
            const start = new Date(
                `${appointment.slot.slotDate}T${appointment.slot.start_time}+06:00`,
            ).getTime();

            const hours = (start - now) / 3600000;

            if (
                !Number.isFinite(hours) ||
                hours <= 0 ||
                hours > 24
            ) {
                continue;
            }

            const type = hours <= 1
                ? T.APPOINTMENT_REMINDER_1H
                : T.APPOINTMENT_REMINDER_24H;

            const label = hours <= 1 ? '1 hour' : '24 hours';

            const recipients = [
                {
                    user: appointment.patient.user,
                    actionUrl: '/patient/appointments',
                },
                {
                    user: appointment.slot.doctor.user,
                    actionUrl: '/doctor/appointments',
                },
            ];

            for (const { user, actionUrl } of recipients) {
                if (!user.isActive || !user.isEmailVerified) continue;

                const dedupeKey =
                    `reminder:${appointment.appointmentid}:${user.userid}:${type}:${start}`;

                try {
                    if (await repo.existsBy({ dedupeKey })) continue;

                    await repo.insert({
                        recipientId: user.userid,
                        type,
                        title: 'Upcoming appointment',
                        message: `Booking #${appointment.appointmentid} starts within ${label}.`,
                        priority: P.REMINDER,
                        actionUrl,
                        dedupeKey,
                    });
                } catch (error: unknown) {
                    if ((error as { code?: string }).code !== '23505') {
                        this.logger.error(
                            'Unable to create appointment reminder',
                            error,
                        );
                    }
                }
            }
        }
    }
}