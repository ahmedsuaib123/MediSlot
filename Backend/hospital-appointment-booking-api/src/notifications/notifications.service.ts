import { ForbiddenException, Injectable, OnModuleInit } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import {
    DataSource,
    In,
    IsNull,
    Not,
    Repository,
    Table,
    TableForeignKey,
} from 'typeorm';
import type { FindOptionsWhere } from 'typeorm';
import { Appointments } from '../appointments/entities/appointments.entity.js';
import { UserRole } from '../users/entities/users.entity.js';
import type { CurrentUser } from '../patients/patients.service.js';
import { NotificationRead } from './entities/notification-read.entity.js';
import { Notifications, NotificationPriority } from './entities/notifications.entity.js';
import { CreateNotificationDto } from './dto/create-notification.dto.js';
import { ListNotificationsDto } from './dto/list-notifications.dto.js';

@Injectable()
export class NotificationsService implements OnModuleInit {
    constructor(
        @InjectRepository(Appointments)
        private readonly appointmentRepo: Repository<Appointments>,
        @InjectRepository(NotificationRead)
        private readonly readRepo: Repository<NotificationRead>,
        @InjectRepository(Notifications)
        private readonly notificationRepo: Repository<Notifications>,
        private readonly db: DataSource,
    ) {}

    // Existing Notification System

    async onModuleInit() {
        if (!this.db.options.synchronize) return;
        const runner = this.db.createQueryRunner();

        try {
            const table = Table.create(
                this.db.getMetadata(NotificationRead),
                this.db.driver,
            );

            table.foreignKeys = [
                new TableForeignKey({
                    name: 'fk_notification_read_user',
                    columnNames: ['user_id'],
                    referencedSchema: 'public',
                    referencedTableName: 'users',
                    referencedColumnNames: ['userid'],
                    onDelete: 'CASCADE',
                }),
                new TableForeignKey({
                    name: 'fk_notification_read_appointment',
                    columnNames: ['appointment_id'],
                    referencedSchema: 'public',
                    referencedTableName: 'appointments',
                    referencedColumnNames: ['appointment_id'],
                    onDelete: 'CASCADE',
                }),
            ];

            await runner.createTable(table, true);
        } finally {
            await runner.release();
        }
    }

    private async getRecentAppointments(user: CurrentUser) {
        const where: FindOptionsWhere<Appointments> = {
            slot: { doctor: { doctorid: Not(IsNull()) } },
        };

        if (user.role === UserRole.PATIENT) {
            where.patient = {
                user: { userid: user.id },
            };
        } else if (user.role === UserRole.DOCTOR) {
            where.slot = {
                doctor: {
                    user: { userid: user.id },
                },
            };
        } else if (user.role !== UserRole.ADMIN) {
            throw new ForbiddenException('Access denied');
        }

        return this.appointmentRepo.find({
            where,
            relations: { slot: true },
            select: {
                appointmentid: true,
                status: true,
                updatedAt: true,
                slot: {
                    slotid: true,
                    slotDate: true,
                    start_time: true,
                },
            },
            order: {
                updatedAt: 'DESC',
                appointmentid: 'DESC',
            },
            take: 30,
        });
    }

    async getNotifications(user: CurrentUser) {
        const appointments = await this.getRecentAppointments(user);

        if (!appointments.length) return [];

        const reads = await this.readRepo.find({
            select: {
                appointmentId: true,
                status: true,
            },
            where: {
                userId: user.id,
                appointmentId: In(
                    appointments.map(a => a.appointmentid),
                ),
            },
        });

        const readKeys = new Set(
            reads.map(read => `${read.appointmentId}:${read.status}`),
        );

        return appointments.map(appointment => ({
            id: appointment.appointmentid,
            status: appointment.status,
            date: appointment.slot.slotDate,
            time: appointment.slot.start_time.slice(0, 5),
            isRead: readKeys.has(
                `${appointment.appointmentid}:${appointment.status}`,
            ),
        }));
    }

    async markAsRead(user: CurrentUser, keys: string[]) {
        const appointments = await this.getRecentAppointments(user);
        const selectedKeys = new Set(keys);

        const reads = appointments
            .filter(appointment =>
                selectedKeys.has(
                    `${appointment.appointmentid}:${appointment.status}`,
                ),
            )
            .map(appointment => ({
                userId: user.id,
                appointmentId: appointment.appointmentid,
                status: appointment.status,
            }));

        if (reads.length > 0) {
            await this.readRepo.upsert(reads, {
                conflictPaths: ['userId', 'appointmentId', 'status'],
                skipUpdateIfNoValuesChanged: true,
            });
        }

        return { success: true };
    }

    // New Event-Based Notification System

    async createNotification(dto: CreateNotificationDto) {
        const notification = this.notificationRepo.create({
            recipientId: dto.recipientId,
            type: dto.type,
            title: dto.title,
            message: dto.message,
            priority: dto.priority ?? NotificationPriority.NORMAL,
            actionUrl: dto.actionUrl ?? null,
            isRead: false,
            readAt: null,
        });

        return this.notificationRepo.save(notification);
    }

    async getInboxNotifications(
        userId: number,
        query: ListNotificationsDto,
    ) {
        const page = query.page ?? 1;
        const limit = query.limit ?? 30;

        const where: FindOptionsWhere<Notifications> = {
            recipientId: userId,
        };

        if (query.filter === 'unread') {
            where.isRead = false;
        }

        if (query.type) {
            where.type = query.type;
        }

        const [items, total] = await this.notificationRepo.findAndCount({
            where,
            order: {
                createdAt: 'DESC',
                notificationId: 'DESC',
            },
            skip: (page - 1) * limit,
            take: limit,
        });

        const unreadCount = await this.notificationRepo.countBy({
            recipientId: userId,
            isRead: false,
        });

        return {
            items,
            total,
            page,
            limit,
            unreadCount,
        };
    }

    async markInboxAsRead(userId: number, ids: number[]) {
        const result = await this.notificationRepo.update(
            {
                recipientId: userId,
                notificationId: In(ids),
                isRead: false,
            },
            {
                isRead: true,
                readAt: new Date(),
            },
        );

        return {
            success: true,
            updated: result.affected ?? 0,
        };
    }

    async markAllInboxAsRead(userId: number) {
        const result = await this.notificationRepo.update(
            {
                recipientId: userId,
                isRead: false,
            },
            {
                isRead: true,
                readAt: new Date(),
            },
        );

        return {
            success: true,
            updated: result.affected ?? 0,
        };
    }
}