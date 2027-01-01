import { BadRequestException, Controller, DefaultValuePipe, Get, ParseIntPipe, Query } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiQuery, ApiTags } from '@nestjs/swagger';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Patients } from './entities/patients.entity.js';
import { Appointments, AppointmentStatus } from '../appointments/entities/appointments.entity.js';
import { UserRole } from '../users/entities/users.entity.js';
import { Roles } from '../auth/roles/roles.decorator.js';

@ApiTags('Admin Patients')
@ApiBearerAuth('JWT-auth')
@Roles(UserRole.ADMIN)
@Controller('admin/patients')
export class AdminPatientsController {
    constructor(
        @InjectRepository(Patients)
        private readonly patientRepo: Repository<Patients>,
        @InjectRepository(Appointments)
        private readonly appointmentRepo: Repository<Appointments>,
    ) {}

    @Get()
    @ApiOperation({ summary: 'List patient profiles and appointment counts' })
    @ApiQuery({ name: 'page', required: false, type: Number })
    @ApiQuery({ name: 'limit', required: false, type: Number })
    @ApiQuery({ name: 'search', required: false, type: String })
    async list(
        @Query('page', new DefaultValuePipe(1), ParseIntPipe) page: number,
        @Query('limit', new DefaultValuePipe(10), ParseIntPipe) limit: number,
        @Query('search') search?: string,
    ) {
        // Validate Pagination
        if (
            !Number.isSafeInteger(page) ||
            page < 1 ||
            page > 100000 ||
            !Number.isSafeInteger(limit) ||
            limit < 1 ||
            limit > 100
        ) {
            throw new BadRequestException('Invalid pagination parameters');
        }

        // Validate Search
        if (
            search !== undefined &&
            (typeof search !== 'string' || search.length > 100)
        ) {
            throw new BadRequestException('Invalid search query');
        }

        // Get Patient Profiles
        const query = this.patientRepo
            .createQueryBuilder('patient')
            .innerJoin('patient.user', 'user')
            .select([
                'patient.patientid',
                'patient.address',
                'patient.emergencyContact',
                'user.userid',
                'user.fullname',
                'user.email',
                'user.contact',
                'user.isActive',
                'user.isEmailVerified',
            ])
            .where('user.role = :role', { role: UserRole.PATIENT });

        // Search Patients
        const term = search?.trim();

        if (term) {
            query.andWhere(
                '(POSITION(LOWER(:term) IN LOWER(user.fullname)) > 0 ' +
                'OR POSITION(LOWER(:term) IN LOWER(user.email)) > 0 ' +
                'OR POSITION(:term IN user.contact) > 0 ' +
                'OR CAST(patient.patientid AS TEXT) = :term ' +
                'OR CAST(user.userid AS TEXT) = :term)',
                { term },
            );
        }

        // Pagination
        const [patients, total] = await query
            .orderBy('patient.patientid', 'DESC')
            .skip((page - 1) * limit)
            .take(limit)
            .getManyAndCount();

        // Get Patient IDs
        const ids = patients.map(patient => patient.patientid);

        // Appointment Statistics
        const counts = ids.length
            ? await this.appointmentRepo
                .createQueryBuilder('appointment')
                .innerJoin('appointment.patient', 'patient')
                .select('patient.patientid', 'patientId')
                .addSelect('COUNT(*)', 'total')
                .addSelect(
                    'COUNT(*) FILTER (WHERE appointment.status = :booked)',
                    'booked',
                )
                .addSelect(
                    'COUNT(*) FILTER (WHERE appointment.status = :completed)',
                    'completed',
                )
                .addSelect(
                    'COUNT(*) FILTER (WHERE appointment.status = :cancelled)',
                    'cancelled',
                )
                .addSelect(
                    'COUNT(*) FILTER (WHERE appointment.status = :noShow)',
                    'noShow',
                )
                .where('patient.patientid IN (:...ids)', { ids })
                .setParameters({
                    booked: AppointmentStatus.BOOKED,
                    completed: AppointmentStatus.COMPLETED,
                    cancelled: AppointmentStatus.CANCELLED,
                    noShow: AppointmentStatus.NO_SHOW,
                })
                .groupBy('patient.patientid')
                .getRawMany<{
                    patientId: number;
                    total: string;
                    booked: string;
                    completed: string;
                    cancelled: string;
                    noShow: string;
                }>()
            : [];

        const byId = new Map(
            counts.map(row => [Number(row.patientId), row]),
        );

        // Return Patient Information
        return {
            data: patients.map(patient => {
                const row = byId.get(patient.patientid);

                return {
                    patientid: patient.patientid,
                    address: patient.address,
                    emergencyContact: patient.emergencyContact,
                    user: patient.user,
                    appointments: {
                        total: Number(row?.total ?? 0),
                        booked: Number(row?.booked ?? 0),
                        completed: Number(row?.completed ?? 0),
                        cancelled: Number(row?.cancelled ?? 0),
                        noShow: Number(row?.noShow ?? 0),
                    },
                };
            }),
            meta: {
                total,
                page,
                limit,
                totalPages: Math.ceil(total / limit),
            },
        };
    }
}