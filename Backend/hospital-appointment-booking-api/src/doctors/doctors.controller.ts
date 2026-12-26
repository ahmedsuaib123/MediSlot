import {Body,Controller,Post,Get,Param,ParseIntPipe,Patch,Delete,Req,Header,StreamableFile} from '@nestjs/common';
import {ApiTags,ApiOperation,ApiResponse,ApiBearerAuth,ApiBody,ApiParam,ApiUnauthorizedResponse,ApiForbiddenResponse,ApiProduces} from '@nestjs/swagger';
import type { Request } from 'express';

import { DoctorsService } from './doctors.service.js';
import { CreateDoctorDto } from './dtos/create-doctor.dto.js';
import { UpdateDoctorDto } from './dtos/update-doctor.dto.js';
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

@ApiTags('Doctors')
@Controller('doctors')
export class DoctorsController {
  constructor(
    private readonly doctorsService: DoctorsService,
  ) {}

  // Create Doctor — Admin

  @Roles(UserRole.ADMIN)
  @Post('create-doctor')
  @ApiBearerAuth('JWT-auth')
  @ApiOperation({
    summary: 'Create a new doctor',
  })
  @ApiBody({
    type: CreateDoctorDto,
  })
  @ApiResponse({
    status: 201,
    description: 'Doctor created successfully.',
  })
  @ApiResponse({
    status: 400,
    description: 'Invalid doctor information.',
  })
  @ApiResponse({
    status: 409,
    description: 'Doctor already exists.',
  })
  @ApiUnauthorizedResponse({
    description: 'Missing or invalid JWT token.',
  })
  @ApiForbiddenResponse({
    description:
      'Only administrators can create doctors.',
  })
  async createDoctor(
    @Body() doctor: CreateDoctorDto,
  ) {
    return this.doctorsService.createDoctor(doctor);
  }

  // Get All Doctors — Public

  @Public()
  @Get()
  @ApiOperation({
    summary: 'Get all active and verified doctors',
  })
  @ApiResponse({
    status: 200,
    description:
      'All doctors retrieved successfully.',
  })
  async getAllDoctors() {
    return this.doctorsService.getAllDoctors();
  }

  // Search By Name — Public

  @Public()
  @Get('name/:name')
  @ApiOperation({
    summary: 'Find a doctor by name',
  })
  @ApiParam({
    name: 'name',
    description: 'Doctor name',
    example: 'John Smith',
  })
  @ApiResponse({
    status: 200,
    description:
      'Doctor search completed successfully.',
  })
  async getDoctorByName(
    @Param('name') name: string,
  ) {
    return this.doctorsService.getDoctorByName(
      name,
    );
  }

  // Search By Specialization — Public

  @Public()
  @Get('specialization/:specialization')
  @ApiOperation({
    summary: 'Find doctors by specialization',
  })
  @ApiParam({
    name: 'specialization',
    description: 'Doctor specialization',
    example: 'Cardiology',
  })
  @ApiResponse({
    status: 200,
    description:
      'Doctors retrieved successfully.',
  })
  async getDoctorBySpecialization(
    @Param('specialization') specialization: string,
  ) {
    return this.doctorsService.getDoctorBySpecialization(
      specialization,
    );
  }

  // Get Public Doctor Details

  @Public()
  @Get(':id/public')
  @ApiOperation({
    summary: 'Get public doctor details',
  })
  @ApiParam({
    name: 'id',
    description: 'Doctor ID',
    example: 1,
  })
  @ApiResponse({
    status: 200,
    description:
      'Public doctor details retrieved successfully.',
  })
  @ApiResponse({
    status: 404,
    description: 'Doctor not found.',
  })
  async getPublicDoctorById(
    @Param('id', ParseIntPipe) id: number,
  ) {
    return this.doctorsService.getPublicDoctorById(
      id,
    );
  }

  // Get Public Doctor Profile Picture

  @Public()
  @Get(':id/profile-picture')
  @Header('X-Content-Type-Options', 'nosniff')
  @Header('Cache-Control', 'no-store')
  @ApiOperation({
    summary: 'Get public doctor profile picture',
  })
  @ApiParam({
    name: 'id',
    description: 'Doctor ID',
    example: 1,
  })
  @ApiProduces(
    'image/jpeg',
    'image/png',
    'image/webp',
  )
  @ApiResponse({
    status: 200,
    description: 'Profile picture retrieved successfully.',
  })
  @ApiResponse({
    status: 404,
    description:
      'Doctor or profile picture not found.',
  })
  async getPublicDoctorProfilePicture(
    @Param('id', ParseIntPipe) id: number,
  ): Promise<StreamableFile> {
    const picture =
      await this.doctorsService.getPublicDoctorProfilePicture(
        id,
      );

    return new StreamableFile(picture.buffer, {
      type: picture.contentType,
    });
  }

  // Get Doctor By ID — Admin Only

  @Roles(UserRole.ADMIN)
  @Get(':id')
  @ApiBearerAuth('JWT-auth')
  @ApiOperation({
    summary: 'Get a doctor by ID',
  })
  @ApiParam({
    name: 'id',
    description: 'Doctor ID',
    example: 1,
  })
  @ApiResponse({
    status: 200,
    description:
      'Doctor retrieved successfully.',
  })
  @ApiResponse({
    status: 404,
    description: 'Doctor not found.',
  })
  @ApiUnauthorizedResponse({
    description: 'Missing or invalid JWT token.',
  })
  @ApiForbiddenResponse({
    description:
      'Only administrators can access this endpoint.',
  })
  async getDoctorById(
    @Param('id', ParseIntPipe) id: number,
  ) {
    return this.doctorsService.getDoctorById(id);
  }

  // Update Doctor — Admin or Own Doctor

  @Roles(UserRole.ADMIN, UserRole.DOCTOR)
  @Patch(':id')
  @ApiBearerAuth('JWT-auth')
  @ApiOperation({
    summary: 'Update doctor information',
  })
  @ApiParam({
    name: 'id',
    description: 'Doctor ID',
    example: 1,
  })
  @ApiBody({
    type: UpdateDoctorDto,
  })
  @ApiResponse({
    status: 200,
    description:
      'Doctor updated successfully.',
  })
  @ApiResponse({
    status: 400,
    description: 'Invalid update information.',
  })
  @ApiResponse({
    status: 404,
    description: 'Doctor not found.',
  })
  @ApiUnauthorizedResponse({
    description:
      'Missing or invalid JWT token.',
  })
  @ApiForbiddenResponse({
    description:
      'Only administrators or the doctor who owns the profile can update doctor information.',
  })
  async updateDoctor(
    @Param('id', ParseIntPipe) id: number,
    @Body() doctor: UpdateDoctorDto,
    @Req() req: AuthenticatedRequest,
  ) {
    return this.doctorsService.updateDoctor(
      id,
      doctor,
      req.user,
    );
  }

  // Delete Doctor — Admin Only

  @Roles(UserRole.ADMIN)
  @Delete(':id')
  @ApiBearerAuth('JWT-auth')
  @ApiOperation({
    summary: 'Delete a doctor by ID',
  })
  @ApiParam({
    name: 'id',
    description: 'Doctor ID',
    example: 1,
  })
  @ApiResponse({
    status: 200,
    description:
      'Doctor deleted successfully.',
  })
  @ApiResponse({
    status: 404,
    description: 'Doctor not found.',
  })
  @ApiUnauthorizedResponse({
    description:
      'Missing or invalid JWT token.',
  })
  @ApiForbiddenResponse({
    description:
      'Only administrators can delete doctors.',
  })
  async deleteDoctor(
    @Param('id', ParseIntPipe) id: number,
  ) {
    return this.doctorsService.deleteDoctor(id);
  }
}