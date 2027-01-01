import { Controller, Get, Query } from '@nestjs/common';
import {
    ApiTags,
    ApiOperation,
    ApiBearerAuth,
    ApiQuery,
    ApiResponse,
    ApiUnauthorizedResponse,
    ApiForbiddenResponse
} from '@nestjs/swagger';

import { AdminAvailabilityService } from './admin-availability.service.js';
import { Roles } from '../auth/roles/roles.decorator.js';
import { UserRole } from '../users/entities/users.entity.js';
import { getDhakaToday } from './availability.rules.js';

@ApiTags('Admin Availability')
@ApiBearerAuth('JWT-auth')
@Roles(UserRole.ADMIN)
@Controller('admin/availability')
export class AdminAvailabilityController {
    constructor(
        private readonly availabilityService: AdminAvailabilityService
    ) {}

    @Get()
    @ApiOperation({
        summary: 'Monitor doctor availability by date'
    })
    @ApiQuery({
        name: 'date',
        required: false,
        example: '2027-01-10'
    })
    @ApiResponse({
        status: 200,
        description: 'Doctor availability retrieved successfully.'
    })
    @ApiResponse({
        status: 400,
        description: 'Invalid availability date.'
    })
    @ApiUnauthorizedResponse()
    @ApiForbiddenResponse()
    async getAvailability(
        @Query('date') date?: string
    ) {
        return this.availabilityService.getAvailability(
            date ?? getDhakaToday()
        );
    }
}