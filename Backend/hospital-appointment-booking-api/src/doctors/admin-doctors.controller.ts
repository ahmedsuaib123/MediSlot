import {
  BadRequestException,
  Controller,
  DefaultValuePipe,
  Get,
  ParseIntPipe,
  Query,
} from '@nestjs/common';
import {
  ApiBearerAuth,
  ApiOperation,
  ApiQuery,
  ApiTags,
} from '@nestjs/swagger';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Doctors } from './entities/doctors.entity.js';
import { Slots, SlotStatus } from '../slots/entities/slots.entity.js';
import { UserRole } from '../users/entities/users.entity.js';
import { Roles } from '../auth/roles/roles.decorator.js';

@ApiTags('Admin Doctors')
@ApiBearerAuth('JWT-auth')
@Roles(UserRole.ADMIN)
@Controller('admin/doctors')
export class AdminDoctorsController {
  constructor(
    @InjectRepository(Doctors)
    private readonly doctorRepo: Repository<Doctors>,
    @InjectRepository(Slots)
    private readonly slotRepo: Repository<Slots>,
  ) {}

  @Get()
  @ApiOperation({
    summary: 'List all doctor profiles for administrators',
  })
  @ApiQuery({
    name: 'page',
    required: false,
    type: Number,
  })
  @ApiQuery({
    name: 'limit',
    required: false,
    type: Number,
  })
  @ApiQuery({
    name: 'search',
    required: false,
    type: String,
  })
  async list(
    @Query('page', new DefaultValuePipe(1), ParseIntPipe)
    page: number,
    @Query('limit', new DefaultValuePipe(10), ParseIntPipe)
    limit: number,
    @Query('search')
    search?: string,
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

    // Get Doctor Profiles
    const query = this.doctorRepo
      .createQueryBuilder('doctor')
      .innerJoin('doctor.user', 'user')
      .select([
        'doctor.doctorid',
        'doctor.specialization',
        'doctor.consultationFee',
        'doctor.experienceYear',
        'user.userid',
        'user.fullname',
        'user.email',
        'user.contact',
        'user.age',
        'user.gender',
        'user.bloodgroup',
        'user.isActive',
        'user.isEmailVerified',
      ])
      .where('user.role = :role', {
        role: UserRole.DOCTOR,
      });

    // Search Doctors
    const term = search?.trim();

    if (term) {
      query.andWhere(
        '(POSITION(LOWER(:term) IN LOWER(user.fullname)) > 0 ' +
        'OR POSITION(LOWER(:term) IN LOWER(user.email)) > 0 ' +
        'OR POSITION(LOWER(:term) IN LOWER(doctor.specialization)) > 0 ' +
        'OR CAST(doctor.doctorid AS TEXT) = :term)',
        { term },
      );
    }

    // Pagination
    const [doctors, total] = await query
      .orderBy('doctor.doctorid', 'DESC')
      .skip((page - 1) * limit)
      .take(limit)
      .getManyAndCount();

    // Get Doctor IDs for Availability Overview
    const ids = doctors.map(doctor => doctor.doctorid);

    const counts = ids.length
      ? await this.slotRepo
          .createQueryBuilder('slot')
          .innerJoin('slot.doctor', 'doctor')
          .select('doctor.doctorid', 'doctorId')
          .addSelect(
            'COUNT(*) FILTER (WHERE slot.status = :available)',
            'available',
          )
          .addSelect(
            'COUNT(*) FILTER (WHERE slot.status = :booked)',
            'booked',
          )
          .where('doctor.doctorid IN (:...ids)', { ids })
          .andWhere(
            "(slot.slotDate + slot.start_time) > (CURRENT_TIMESTAMP AT TIME ZONE 'Asia/Dhaka')",
          )
          .setParameters({
            available: SlotStatus.AVAILABLE,
            booked: SlotStatus.BOOKED,
          })
          .groupBy('doctor.doctorid')
          .getRawMany<{
            doctorId: number;
            available: string;
            booked: string;
          }>()
      : [];

    const byId = new Map(
      counts.map(row => [
        Number(row.doctorId),
        row,
      ]),
    );

    // Return Doctor Information
    return {
      data: doctors.map(doctor => ({
        doctorid: doctor.doctorid,
        specialization: doctor.specialization,
        consultationFee: doctor.consultationFee,
        experienceYear: doctor.experienceYear,
        user: doctor.user,
        availableSlots: Number(
          byId.get(doctor.doctorid)?.available ?? 0,
        ),
        bookedSlots: Number(
          byId.get(doctor.doctorid)?.booked ?? 0,
        ),
      })),
      meta: {
        total,
        page,
        limit,
        totalPages: Math.ceil(total / limit),
      },
    };
  }
}