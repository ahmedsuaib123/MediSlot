import {
    BadRequestException,
    Controller,
    Get,
    Header,
    Query
} from '@nestjs/common';

import {
    ApiBearerAuth,
    ApiOperation,
    ApiPropertyOptional,
    ApiTags
} from '@nestjs/swagger';

import { InjectRepository } from '@nestjs/typeorm';

import {
    IsDateString,
    IsEnum,
    IsOptional,
    IsString,
    Matches,
    MaxLength
} from 'class-validator';

import { Repository } from 'typeorm';
import { Appointments, AppointmentStatus } from './entities/appointments.entity.js';
import { PaginationDto } from '../common/pagination.dto.js';
import { UserRole } from '../users/entities/users.entity.js';
import { Roles } from '../auth/roles/roles.decorator.js';

class AdminAppointmentQueryDto extends PaginationDto {
    @ApiPropertyOptional({ enum: AppointmentStatus })
    @IsOptional()
    @IsEnum(AppointmentStatus)
    status?: AppointmentStatus;

    @ApiPropertyOptional({ example: 'Rohan', maxLength: 100 })
    @IsOptional()
    @IsString()
    @MaxLength(100)
    search?: string;

    @ApiPropertyOptional({ example: '2026-12-01' })
    @IsOptional()
    @Matches(/^\d{4}-\d{2}-\d{2}$/)
    @IsDateString({ strict: true })
    from?: string;

    @ApiPropertyOptional({ example: '2026-12-31' })
    @IsOptional()
    @Matches(/^\d{4}-\d{2}-\d{2}$/)
    @IsDateString({ strict: true })
    to?: string;
}

@ApiTags('Admin Appointments')
@ApiBearerAuth('JWT-auth')
@Roles(UserRole.ADMIN)
@Controller('admin/appointments')
export class AdminAppointmentsController {
    constructor(
        @InjectRepository(Appointments)
        private readonly appointmentRepo: Repository<Appointments>
    ) {}

    @Get()
    @Header('Cache-Control', 'private, no-store')
    @ApiOperation({
        summary: 'List appointment records with search and date filters'
    })
    async list(@Query() q: AdminAppointmentQueryDto) {
        const page = q.page ?? 1;
        const limit = q.limit ?? 10;

        if (!Number.isSafeInteger(page) || page > 100000) {
            throw new BadRequestException('Invalid page number');
        }

        if (q.from && q.to && q.from > q.to) {
            throw new BadRequestException(
                'Start date must not be after end date'
            );
        }

        const query = this.appointmentRepo
            .createQueryBuilder('appointment')
            .innerJoin('appointment.patient', 'patient')
            .innerJoin('patient.user', 'patientUser')
            .innerJoin('appointment.slot', 'slot')
            .leftJoin('slot.doctor', 'doctor')
            .leftJoin('doctor.user', 'doctorUser')
            .select('appointment.appointmentid', 'id')
            .addSelect('patient.patientid', 'patientId')
            .addSelect('patientUser.fullname', 'patientName')
            .addSelect('doctor.doctorid', 'doctorId')
            .addSelect('doctorUser.fullname', 'doctorName')
            .addSelect('doctor.specialization', 'specialization')
            .addSelect('slot.slotid', 'slotId')
            .addSelect('CAST(slot.slotDate AS TEXT)', 'slotDate')
            .addSelect('slot.start_time', 'startTime')
            .addSelect('slot.end_time', 'endTime')
            .addSelect('appointment.consultationFee', 'consultationFee')
            .addSelect('appointment.status', 'status')
            .where('1 = 1');

        // Search appointments
        const term = q.search?.trim();

        if (term) {
            const exactBooking = /^Booking #([1-9]\d*)$/i.exec(term);

            if (exactBooking) {
                query.andWhere(
                    'CAST(appointment.appointmentid AS TEXT) = :bookingId',
                    { bookingId: exactBooking[1] }
                );
            } else {
                query.andWhere(
                    '(POSITION(LOWER(:term) IN LOWER(patientUser.fullname)) > 0 ' +
                    'OR POSITION(LOWER(:term) IN LOWER(doctorUser.fullname)) > 0 ' +
                    'OR CAST(appointment.appointmentid AS TEXT) = :term)',
                    { term }
                );
            }
        }

        if (q.status) {
            query.andWhere('appointment.status = :status', {
                status: q.status
            });
        }

        if (q.from) {
            query.andWhere('slot.slotDate >= :from', {
                from: q.from
            });
        }

        if (q.to) {
            query.andWhere('slot.slotDate <= :to', {
                to: q.to
            });
        }

        const total = await query.getCount();

        const items = await query
            .orderBy('appointment.bookedAt', 'DESC')
            .addOrderBy('appointment.appointmentid', 'DESC')
            .offset((page - 1) * limit)
            .limit(limit)
            .getRawMany();

        return {
            items,
            total,
            page,
            limit,
            totalPages: Math.ceil(total / limit)
        };
    }
}