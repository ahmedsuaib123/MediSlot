import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { Appointments } from '../appointments/entities/appointments.entity.js';
import { NotificationRead } from './entities/notification-read.entity.js';
import { Notifications } from './entities/notifications.entity.js';
import { NotificationsController } from './notifications.controller.js';
import { NotificationsService } from './notifications.service.js';
import {
    UserNotificationSubscriber,
    AppointmentNotificationSubscriber,
    NotificationReminderService,
} from './notification-events.service.js';

@Module({
    imports: [
        TypeOrmModule.forFeature([
            Appointments,
            NotificationRead,
            Notifications,
        ]),
    ],
    controllers: [NotificationsController],
    providers: [
        NotificationsService,
        UserNotificationSubscriber,
        AppointmentNotificationSubscriber,
        NotificationReminderService,
    ],
    exports: [NotificationsService],
})
export class NotificationsModule {}