import {
    Controller,
    Post,
    Put,
    Body,
    Get,
    ParseIntPipe,
    Param,
    Query,
    Patch,
    Delete,
    Req
} from '@nestjs/common';

import {
    ApiTags,
    ApiOperation,
    ApiResponse,
    ApiBearerAuth,
    ApiBody,
    ApiParam,
    ApiQuery,
    ApiUnauthorizedResponse,
    ApiForbiddenResponse
} from '@nestjs/swagger';

import type { Request } from 'express';

import { SlotsService } from './slots.service.js';
import { CreateSlotDto } from './dtos/create-slot.dto.js';
import { UpdateSlotDto } from './dtos/update-slot.dto.js';
import { SaveAvailabilityDto } from './dtos/save-availability.dto.js';
import { Public } from '../auth/public.decorator.js';
import { Roles } from '../auth/roles/roles.decorator.js';
import { UserRole } from '../users/entities/users.entity.js';

type AuthenticatedRequest = Request & {
    user: {
        id: number;
        email: string;
        role: UserRole;
    };
};

@ApiTags('Slots')
@Controller('slots')
export class SlotsController {
    constructor(private readonly slotsService: SlotsService) {}

    // Get Doctor Availability
    @Roles(UserRole.DOCTOR)
    @Get('my-availability')
    @ApiBearerAuth('JWT-auth')
    @ApiOperation({ summary: 'Get predefined doctor availability slots' })
    @ApiQuery({ name: 'date', example: '2027-01-10' })
    @ApiResponse({ status: 200, description: 'Availability retrieved.' })
    @ApiUnauthorizedResponse()
    @ApiForbiddenResponse()
    async getMyAvailability(
        @Query('date') date: string,
        @Req() req: AuthenticatedRequest
    ) {
        return this.slotsService.getMyAvailability(
            date,
            req.user
        );
    }

    // Save Doctor Availability
    @Roles(UserRole.DOCTOR)
    @Put('my-availability')
    @ApiBearerAuth('JWT-auth')
    @ApiOperation({ summary: 'Save selected doctor availability slots' })
    @ApiBody({ type: SaveAvailabilityDto })
    @ApiResponse({ status: 200, description: 'Availability saved.' })
    @ApiResponse({ status: 400, description: 'Invalid date or time.' })
    @ApiResponse({ status: 409, description: 'Slot conflict.' })
    @ApiUnauthorizedResponse()
    @ApiForbiddenResponse()
    async saveMyAvailability(
        @Body() dto: SaveAvailabilityDto,
        @Req() req: AuthenticatedRequest
    ) {
        return this.slotsService.saveMyAvailability(
            dto,
            req.user
        );
    }

    // Create Slot
    @Roles(UserRole.ADMIN, UserRole.DOCTOR)
    @Post('create-slot')
    @ApiBearerAuth('JWT-auth')
    @ApiOperation({ summary: 'Create a new appointment slot' })
    @ApiBody({ type: CreateSlotDto })
    @ApiResponse({ status: 201, description: 'Slot created successfully.' })
    @ApiResponse({ status: 400, description: 'Invalid slot information.' })
    @ApiUnauthorizedResponse()
    @ApiForbiddenResponse()
    async createSlot(
        @Body() slot: CreateSlotDto,
        @Req() req: AuthenticatedRequest
    ) {
        return this.slotsService.createSlot(slot, req.user);
    }

    // Get All Slots
    @Public()
    @Get()
    @ApiOperation({ summary: 'Get all appointment slots' })
    @ApiResponse({ status: 200, description: 'Slots retrieved.' })
    async getAllSlots() {
        return this.slotsService.getAllSlots();
    }

    // Get All Booked Slots
    @Public()
    @Get('booked')
    @ApiOperation({ summary: 'Get all booked appointment slots' })
    @ApiResponse({ status: 200, description: 'Booked slots retrieved.' })
    async getAllBookedSlots() {
        return this.slotsService.getAllBookedSlots();
    }

    // Get All Available Slots
    @Public()
    @Get('available')
    @ApiOperation({ summary: 'Get all available appointment slots' })
    @ApiResponse({ status: 200, description: 'Available slots retrieved.' })
    async getAllAvailableSlots() {
        return this.slotsService.getAllAvailableSlots();
    }

    // Get Slot By ID
    @Roles(UserRole.ADMIN)
    @Get(':id')
    @ApiBearerAuth('JWT-auth')
    @ApiOperation({ summary: 'Get an appointment slot by ID' })
    @ApiParam({ name: 'id', example: 1 })
    @ApiResponse({ status: 200, description: 'Slot retrieved.' })
    @ApiResponse({ status: 404, description: 'Slot not found.' })
    @ApiUnauthorizedResponse()
    @ApiForbiddenResponse()
    async getSlotById(
        @Param('id', ParseIntPipe) id: number
    ) {
        return this.slotsService.getSlotById(id);
    }

    // Get Doctor Slots
    @Roles(UserRole.ADMIN)
    @Get('doctor/:doctorId')
    @ApiBearerAuth('JWT-auth')
    @ApiOperation({ summary: 'Get all slots belonging to a doctor' })
    @ApiParam({ name: 'doctorId', example: 1 })
    @ApiResponse({ status: 200, description: 'Doctor slots retrieved.' })
    @ApiUnauthorizedResponse()
    @ApiForbiddenResponse()
    async getSlotsByDoctorId(
        @Param('doctorId', ParseIntPipe) doctorId: number
    ) {
        return this.slotsService.getSlotsByDoctorId(doctorId);
    }

    // Get Doctor Available Slots
    @Public()
    @Get('doctor/:doctorId/available')
    @ApiOperation({ summary: 'Get available slots for a doctor' })
    @ApiParam({ name: 'doctorId', example: 1 })
    @ApiResponse({ status: 200, description: 'Available slots retrieved.' })
    async getAvailableSlotsByDoctorId(
        @Param('doctorId', ParseIntPipe) doctorId: number
    ) {
        return this.slotsService.getAvailableSlotsByDoctorId(doctorId);
    }

    // Get Doctor Booked Slots
    @Public()
    @Get('doctor/:doctorId/booked')
    @ApiOperation({ summary: 'Get booked slots for a doctor' })
    @ApiParam({ name: 'doctorId', example: 1 })
    @ApiResponse({ status: 200, description: 'Booked slots retrieved.' })
    async getBookedSlotsByDoctorId(
        @Param('doctorId', ParseIntPipe) doctorId: number
    ) {
        return this.slotsService.getBookedSlotsByDoctorId(doctorId);
    }

    // Update Slot
    @Roles(UserRole.ADMIN, UserRole.DOCTOR)
    @Patch(':id')
    @ApiBearerAuth('JWT-auth')
    @ApiOperation({ summary: 'Update an appointment slot' })
    @ApiParam({ name: 'id', example: 1 })
    @ApiBody({ type: UpdateSlotDto })
    @ApiResponse({ status: 200, description: 'Slot updated successfully.' })
    @ApiResponse({ status: 400, description: 'Invalid slot information.' })
    @ApiResponse({ status: 404, description: 'Slot not found.' })
    @ApiUnauthorizedResponse()
    @ApiForbiddenResponse()
    async updateSlot(
        @Param('id', ParseIntPipe) id: number,
        @Body() slot: UpdateSlotDto,
        @Req() req: AuthenticatedRequest
    ) {
        return this.slotsService.updateSlot(id, slot, req.user);
    }

    // Delete Slot
    @Roles(UserRole.ADMIN, UserRole.DOCTOR)
    @Delete(':id')
    @ApiBearerAuth('JWT-auth')
    @ApiOperation({ summary: 'Delete an appointment slot' })
    @ApiParam({ name: 'id', example: 1 })
    @ApiResponse({ status: 200, description: 'Slot deleted successfully.' })
    @ApiResponse({ status: 404, description: 'Slot not found.' })
    @ApiUnauthorizedResponse()
    @ApiForbiddenResponse()
    async deleteSlot(
        @Param('id', ParseIntPipe) id: number,
        @Req() req: AuthenticatedRequest
    ) {
        return this.slotsService.deleteSlot(id, req.user);
    }
}