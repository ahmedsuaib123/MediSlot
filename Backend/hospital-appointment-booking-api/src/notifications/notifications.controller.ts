import { Body, Controller, Get, Header, Patch, Query, Req } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import { Roles } from '../auth/roles/roles.decorator.js';
import { UserRole } from '../users/entities/users.entity.js';
import type { CurrentUser } from '../patients/patients.service.js';
import { NotificationsService } from './notifications.service.js';
import { MarkNotificationsReadDto } from './dto/mark-notifications-read.dto.js';
import { ListNotificationsDto } from './dto/list-notifications.dto.js';
import { MarkInboxNotificationsReadDto } from './dto/mark-inbox-notifications-read.dto.js';

@ApiTags('Notifications')
@ApiBearerAuth('JWT-auth')
@Controller('notifications')
@Roles(UserRole.ADMIN, UserRole.DOCTOR, UserRole.PATIENT)
export class NotificationsController {
    constructor(
        private readonly notificationsService: NotificationsService,
    ) {}

    // Existing Notification Endpoints

    @Get()
    @Header('Cache-Control', 'private, no-store')
    @ApiOperation({ summary: 'Get existing appointment notifications' })
    getNotifications(@Req() request: { user: CurrentUser }) {
        return this.notificationsService.getNotifications(request.user);
    }

    @Patch()
    @Header('Cache-Control', 'private, no-store')
    @ApiOperation({ summary: 'Mark existing appointment notifications as read' })
    markAsRead(
        @Req() request: { user: CurrentUser },
        @Body() dto: MarkNotificationsReadDto,
    ) {
        return this.notificationsService.markAsRead(
            request.user,
            dto.keys,
        );
    }

    // New Event-Based Notification Endpoints

    @Get('inbox')
    @Header('Cache-Control', 'private, no-store')
    @ApiOperation({ summary: 'Get my persistent notifications' })
    getInboxNotifications(
        @Req() request: { user: CurrentUser },
        @Query() query: ListNotificationsDto,
    ) {
        return this.notificationsService.getInboxNotifications(
            request.user.id,
            query,
        );
    }

    @Patch('inbox/read')
    @Header('Cache-Control', 'private, no-store')
    @ApiOperation({ summary: 'Mark selected inbox notifications as read' })
    markInboxAsRead(
        @Req() request: { user: CurrentUser },
        @Body() dto: MarkInboxNotificationsReadDto,
    ) {
        return this.notificationsService.markInboxAsRead(
            request.user.id,
            dto.ids,
        );
    }

    @Patch('inbox/read-all')
    @Header('Cache-Control', 'private, no-store')
    @ApiOperation({ summary: 'Mark all my inbox notifications as read' })
    markAllInboxAsRead(@Req() request: { user: CurrentUser }) {
        return this.notificationsService.markAllInboxAsRead(
            request.user.id,
        );
    }
}