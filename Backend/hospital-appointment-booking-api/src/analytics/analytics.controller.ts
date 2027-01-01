import { Controller, Get, Header, Req } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import { Roles } from '../auth/roles/roles.decorator.js';
import { UserRole } from '../users/entities/users.entity.js';
import type { CurrentUser } from '../patients/patients.service.js';
import { AnalyticsService } from './analytics.service.js';

@ApiTags('Analytics')
@ApiBearerAuth('JWT-auth')
@Roles(UserRole.ADMIN, UserRole.DOCTOR, UserRole.PATIENT)
@Controller('analytics')
export class AnalyticsController {
    constructor(
        private readonly analyticsService: AnalyticsService,
    ) {}

    @Get('dashboard')
    @Header('Cache-Control', 'private, no-store')
    @ApiOperation({
        summary: 'Get role-based dashboard analytics',
    })
    getDashboard(@Req() request: { user: CurrentUser }) {
        return this.analyticsService.getDashboard(request.user);
    }
}