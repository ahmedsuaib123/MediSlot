import {
    Injectable,
    BadRequestException,
    NotFoundException,
    ConflictException,
    ForbiddenException
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { DataSource, Repository } from 'typeorm';
import type { EntityManager, FindOptionsWhere } from 'typeorm';

import { Slots, SlotStatus } from './entities/slots.entity.js';
import { CreateSlotDto } from './dtos/create-slot.dto.js';
import { UpdateSlotDto } from './dtos/update-slot.dto.js';
import { SaveAvailabilityDto } from './dtos/save-availability.dto.js';
import { Doctors } from '../doctors/entities/doctors.entity.js';
import { Appointments } from '../appointments/entities/appointments.entity.js';
import { UserRole } from '../users/entities/users.entity.js';

import {
    getAvailabilityRange,
    generatePredefinedSlots,
    validateAvailabilityDate,
    validatePredefinedSlot,
    validateDate,
    normalizeTime
} from './availability.rules.js';

type AuthenticatedUser = {
    id: number;
    email: string;
    role: UserRole;
};

@Injectable()
export class SlotsService {
    constructor(
        @InjectRepository(Slots)
        private readonly slotRepo: Repository<Slots>,

        @InjectRepository(Doctors)
        private readonly doctorRepo: Repository<Doctors>,

        @InjectRepository(Appointments)
        private readonly appointmentRepo: Repository<Appointments>,

        private readonly dataSource: DataSource
    ) {}

    private getDhakaDateTime(): string {
        const parts = new Intl.DateTimeFormat('en-GB', {
            timeZone: 'Asia/Dhaka',
            year: 'numeric',
            month: '2-digit',
            day: '2-digit',
            hour: '2-digit',
            minute: '2-digit',
            hourCycle: 'h23'
        }).formatToParts(new Date());

        const values = Object.fromEntries(
            parts.map(part => [part.type, part.value])
        );

        return `${values.year}-${values.month}-${values.day}T${values.hour}:${values.minute}`;
    }

    private getSlotDateTime(date: string, time: string): string {
        return `${date}T${time.slice(0, 5)}`;
    }

    private isFutureSlot(slot: Slots): boolean {
        return this.getSlotDateTime(
            slot.slotDate,
            slot.start_time
        ) > this.getDhakaDateTime();
    }

    private formatSlot(slot: Slots) {
        return {
            slotid: slot.slotid,
            doctorid: slot.doctor.doctorid,
            doctorname: slot.doctor.user.fullname,
            slotDate: slot.slotDate,
            start_time: slot.start_time,
            end_time: slot.end_time,
            status: slot.status
        };
    }

    // Doctor Authorization
    private async getAuthorizedDoctor(
        currentUser: AuthenticatedUser,
        doctorId?: number
    ): Promise<Doctors> {
        let doctor: Doctors | null = null;

        if (currentUser.role === UserRole.ADMIN) {
            if (!doctorId) {
                throw new BadRequestException('Doctor ID is required.');
            }

            doctor = await this.doctorRepo.findOne({
                where: { doctorid: doctorId },
                relations: { user: true }
            });
        } else if (currentUser.role === UserRole.DOCTOR) {
            doctor = await this.doctorRepo.findOne({
                where: {
                    user: { userid: currentUser.id }
                },
                relations: { user: true }
            });

            if (
                doctor &&
                doctorId !== undefined &&
                doctor.doctorid !== doctorId
            ) {
                throw new ForbiddenException(
                    'You cannot manage another doctor profile.'
                );
            }
        } else {
            throw new ForbiddenException(
                'You are not allowed to manage slots.'
            );
        }

        if (!doctor) {
            throw new NotFoundException('Doctor profile not found.');
        }

        if (!doctor.user.isActive || !doctor.user.isEmailVerified) {
            throw new ForbiddenException(
                'Only active and verified doctors can manage slots.'
            );
        }

        return doctor;
    }

    // Prevent Concurrent Schedule Changes
    private async lockDoctorDate(
        manager: EntityManager,
        doctorId: number,
        date: string
    ) {
        await manager.query(
            'SELECT pg_advisory_xact_lock(hashtextextended($1, 0))',
            [`slot:${doctorId}:${date}`]
        );
    }

    private async findSlot(
        repository: Repository<Slots>,
        id: number
    ) {
        const slot = await repository.findOne({
            where: { slotid: id },
            relations: { doctor: { user: true } }
        });

        if (!slot) {
            throw new NotFoundException('Slot Not Found');
        }

        return slot;
    }

    private async findSlots(
        repository: Repository<Slots>,
        where: FindOptionsWhere<Slots> = {}
    ) {
        return repository.find({
            where,
            relations: { doctor: { user: true } },
            order: {
                slotDate: 'ASC',
                start_time: 'ASC',
                slotid: 'ASC'
            }
        });
    }

    private overlaps(
        start: string,
        end: string,
        slot: Slots
    ) {
        return normalizeTime(start) < normalizeTime(slot.end_time) &&
            normalizeTime(end) > normalizeTime(slot.start_time);
    }

    private async checkOverlappingSlot(
        repository: Repository<Slots>,
        doctorId: number,
        date: string,
        startTime: string,
        endTime: string,
        excludeSlotId?: number
    ) {
        const existing = await this.findSlots(repository, {
            doctor: { doctorid: doctorId },
            slotDate: date
        });

        if (existing.some(slot =>
            slot.slotid !== excludeSlotId &&
            this.overlaps(startTime, endTime, slot)
        )) {
            throw new ConflictException(
                'Doctor already has a slot at this time.'
            );
        }
    }

    // Identify All Slots With Appointment History
    private async getUsedSlotIds(
        manager: EntityManager,
        ids: number[]
    ): Promise<Set<number>> {
        if (!ids.length) return new Set<number>();

        const rows: { slot_id: number }[] = await manager.query(
            'SELECT DISTINCT slot_id FROM appointments WHERE slot_id = ANY($1::int[])',
            [ids]
        );

        return new Set(rows.map(row => Number(row.slot_id)));
    }

    // Prepare Availability Grid
    private async availabilityView(
        manager: EntityManager,
        doctorId: number,
        date: string
    ) {
        const range = getAvailabilityRange();
        const existing = await this.findSlots(
            manager.getRepository(Slots),
            {
                doctor: { doctorid: doctorId },
                slotDate: date
            }
        );

        const used = await this.getUsedSlotIds(
            manager,
            existing.map(slot => slot.slotid)
        );

        const predefined = generatePredefinedSlots();

        const legacySlots = existing.filter(slot =>
            !predefined.some(item =>
                normalizeTime(item.start_time) === normalizeTime(slot.start_time) &&
                normalizeTime(item.end_time) === normalizeTime(slot.end_time)
            )
        );

        const slots = predefined.map(item => {
            const matches = existing.filter(slot =>
                normalizeTime(slot.start_time) === normalizeTime(item.start_time) &&
                normalizeTime(slot.end_time) === normalizeTime(item.end_time)
            );

            const saved = matches[0];

            const booked = matches.some(
                slot => slot.status === SlotStatus.BOOKED
            );

            const protectedSlot = matches.some(
                slot => used.has(slot.slotid)
            );

            const blockedByLegacy = legacySlots.some(slot =>
                this.overlaps(item.start_time, item.end_time, slot)
            );

            return {
                ...item,
                slotid: saved?.slotid ?? null,
                selected: matches.length > 0,
                status: booked
                    ? SlotStatus.BOOKED
                    : saved
                        ? SlotStatus.AVAILABLE
                        : 'UNSELECTED',
                locked: booked || protectedSlot || blockedByLegacy,
                blockedByLegacy
            };
        });

        return {
            doctorId,
            slotDate: date,
            ...range,
            canEdit: date >= range.minDate && date <= range.maxDate,
            slots,
            legacySlots: legacySlots.map(slot => this.formatSlot(slot))
        };
    }

    // Get Doctor Availability
    async getMyAvailability(
        date: string,
        currentUser: AuthenticatedUser
    ) {
        if (currentUser.role !== UserRole.DOCTOR) {
            throw new ForbiddenException('Doctor access required.');
        }

        validateDate(date);

        const doctor = await this.getAuthorizedDoctor(currentUser);

        return this.availabilityView(
            this.appointmentRepo.manager,
            doctor.doctorid,
            date
        );
    }

    // Save Multiple Selected Slots
    async saveMyAvailability(
        dto: SaveAvailabilityDto,
        currentUser: AuthenticatedUser
    ) {
        if (currentUser.role !== UserRole.DOCTOR) {
            throw new ForbiddenException('Doctor access required.');
        }

        validateAvailabilityDate(dto.slotDate);

        const doctor = await this.getAuthorizedDoctor(currentUser);
        const predefined = generatePredefinedSlots();
        const selected = new Set(dto.startTimes);

        if (dto.startTimes.some(time =>
            !predefined.some(slot => slot.start_time === time)
        )) {
            throw new BadRequestException(
                'One or more selected slots are invalid.'
            );
        }

        return this.dataSource.transaction(async manager => {
            const repository = manager.getRepository(Slots);

            await this.lockDoctorDate(
                manager,
                doctor.doctorid,
                dto.slotDate
            );

            validateAvailabilityDate(dto.slotDate);

            // Lock Existing Slot Rows Against Concurrent Booking
            await manager.query(
                'SELECT slotid FROM slots WHERE doctorid = $1 AND "slotDate" = $2 ORDER BY slotid FOR UPDATE',
                [doctor.doctorid, dto.slotDate]
            );

            const existing = await this.findSlots(repository, {
                doctor: { doctorid: doctor.doctorid },
                slotDate: dto.slotDate
            });

            const used = await this.getUsedSlotIds(
                manager,
                existing.map(slot => slot.slotid)
            );

            const removable: Slots[] = [];

            for (const slot of existing) {
                const item = predefined.find(value =>
                    normalizeTime(value.start_time) === normalizeTime(slot.start_time) &&
                    normalizeTime(value.end_time) === normalizeTime(slot.end_time)
                );

                // Preserve Existing Non-Standard Slots
                if (!item) continue;

                if (selected.has(item.start_time)) continue;

                if (
                    slot.status === SlotStatus.BOOKED ||
                    used.has(slot.slotid)
                ) {
                    throw new ConflictException(
                        'Booked slots or slots with appointment history cannot be deselected.'
                    );
                }

                removable.push(slot);
            }

            const removedIds = new Set(
                removable.map(slot => slot.slotid)
            );

            const remaining = existing.filter(
                slot => !removedIds.has(slot.slotid)
            );

            const newSlots: Slots[] = [];

            for (const item of predefined) {
                if (!selected.has(item.start_time)) continue;

                const alreadyExists = remaining.some(slot =>
                    normalizeTime(slot.start_time) === normalizeTime(item.start_time) &&
                    normalizeTime(slot.end_time) === normalizeTime(item.end_time)
                );

                if (alreadyExists) continue;

                if (remaining.some(slot =>
                    this.overlaps(item.start_time, item.end_time, slot)
                )) {
                    throw new ConflictException(
                        'A selected slot overlaps an existing appointment slot.'
                    );
                }

                newSlots.push(repository.create({
                    doctor,
                    slotDate: dto.slotDate,
                    start_time: item.start_time,
                    end_time: item.end_time,
                    status: SlotStatus.AVAILABLE
                }));
            }

            if (removable.length) {
                await repository.remove(removable);
            }

            if (newSlots.length) {
                await repository.save(newSlots);
            }

            return this.availabilityView(
                manager,
                doctor.doctorid,
                dto.slotDate
            );
        });
    }

    // Create Individual Slot
    async createSlot(
        slot: CreateSlotDto,
        currentUser: AuthenticatedUser
    ) {
        const doctor = await this.getAuthorizedDoctor(
            currentUser,
            slot.doctorId
        );

        validateAvailabilityDate(slot.slotDate);
        validatePredefinedSlot(slot.start_time, slot.end_time);

        return this.dataSource.transaction(async manager => {
            const repository = manager.getRepository(Slots);

            await this.lockDoctorDate(
                manager,
                doctor.doctorid,
                slot.slotDate
            );

            validateAvailabilityDate(slot.slotDate);

            await this.checkOverlappingSlot(
                repository,
                doctor.doctorid,
                slot.slotDate,
                slot.start_time,
                slot.end_time
            );

            const saved = await repository.save(
                repository.create({
                    doctor,
                    slotDate: slot.slotDate,
                    start_time: slot.start_time,
                    end_time: slot.end_time,
                    status: SlotStatus.AVAILABLE
                })
            );

            return this.formatSlot(
                await this.findSlot(repository, saved.slotid)
            );
        });
    }

    // Get All Slots
    async getAllSlots() {
        const slots = await this.findSlots(this.slotRepo);

        return slots.length
            ? slots.map(slot => this.formatSlot(slot))
            : 'No Slots Found';
    }

    // Get Slot By ID
    async getSlotById(id: number) {
        return this.formatSlot(
            await this.findSlot(this.slotRepo, id)
        );
    }

    // Get Slots By Doctor
    async getSlotsByDoctorId(doctorId: number) {
        const slots = await this.findSlots(this.slotRepo, {
            doctor: { doctorid: doctorId }
        });

        return slots.length
            ? slots.map(slot => this.formatSlot(slot))
            : 'No Slots Found For This Doctor';
    }

    // Get Doctor Available Slots
    async getAvailableSlotsByDoctorId(doctorId: number) {
        const slots = await this.findSlots(this.slotRepo, {
            doctor: { doctorid: doctorId },
            status: SlotStatus.AVAILABLE
        });

        const future = slots.filter(slot => this.isFutureSlot(slot));

        return future.length
            ? future.map(slot => this.formatSlot(slot))
            : 'No Available Slots Found for this Doctor';
    }

    // Get Doctor Booked Slots
    async getBookedSlotsByDoctorId(doctorId: number) {
        const slots = await this.findSlots(this.slotRepo, {
            doctor: { doctorid: doctorId },
            status: SlotStatus.BOOKED
        });

        return slots.length
            ? slots.map(slot => this.formatSlot(slot))
            : 'No Booked Slots Found for this Doctor';
    }

    // Get All Available Slots
    async getAllAvailableSlots() {
        const slots = await this.findSlots(this.slotRepo, {
            status: SlotStatus.AVAILABLE
        });

        const future = slots.filter(slot => this.isFutureSlot(slot));

        return future.length
            ? future.map(slot => this.formatSlot(slot))
            : 'No Available Slots Found';
    }

    // Get All Booked Slots
    async getAllBookedSlots() {
        const slots = await this.findSlots(this.slotRepo, {
            status: SlotStatus.BOOKED
        });

        return slots.length
            ? slots.map(slot => this.formatSlot(slot))
            : 'No Booked Slots Found';
    }

    // Lock Existing Slot In Consistent Order
    private async lockExistingSlot(
        manager: EntityManager,
        id: number,
        currentUser: AuthenticatedUser,
        targetDate?: string
    ) {
        const repository = manager.getRepository(Slots);
        const original = await this.findSlot(repository, id);

        await this.getAuthorizedDoctor(
            currentUser,
            original.doctor.doctorid
        );

        const dates = [...new Set([
            original.slotDate,
            targetDate ?? original.slotDate
        ])].sort();

        for (const date of dates) {
            await this.lockDoctorDate(
                manager,
                original.doctor.doctorid,
                date
            );
        }

        await manager.query(
            'SELECT slotid FROM slots WHERE slotid = $1 FOR UPDATE',
            [id]
        );

        const slot = await this.findSlot(repository, id);

        if (
            slot.slotDate !== original.slotDate ||
            slot.doctor.doctorid !== original.doctor.doctorid
        ) {
            throw new ConflictException(
                'Slot information changed. Please refresh and try again.'
            );
        }

        return slot;
    }

    // Update Individual Slot
    async updateSlot(
        id: number,
        dto: UpdateSlotDto,
        currentUser: AuthenticatedUser
    ) {
        if (!Object.keys(dto).length) {
            throw new BadRequestException(
                'At least one field is required.'
            );
        }

        if (dto.slotDate !== undefined) {
            validateAvailabilityDate(dto.slotDate);
        }

        return this.dataSource.transaction(async manager => {
            const repository = manager.getRepository(Slots);

            const slot = await this.lockExistingSlot(
                manager,
                id,
                currentUser,
                dto.slotDate
            );

            if (slot.status !== SlotStatus.AVAILABLE) {
                throw new ConflictException(
                    'Booked Slot Cannot Be Updated'
                );
            }

            const used = await this.getUsedSlotIds(manager, [id]);

            if (used.has(id)) {
                throw new ConflictException(
                    'This Slot Has Appointment History and Cannot Be Updated'
                );
            }

            const date = dto.slotDate ?? slot.slotDate;
            const startTime = dto.start_time ?? slot.start_time;
            const endTime = dto.end_time ?? slot.end_time;

            validateAvailabilityDate(slot.slotDate);
            validateAvailabilityDate(date);
            validatePredefinedSlot(startTime, endTime);

            await this.checkOverlappingSlot(
                repository,
                slot.doctor.doctorid,
                date,
                startTime,
                endTime,
                id
            );

            slot.slotDate = date;
            slot.start_time = startTime;
            slot.end_time = endTime;

            await repository.save(slot);

            return this.formatSlot(
                await this.findSlot(repository, id)
            );
        });
    }

    // Delete Individual Slot
    async deleteSlot(
        id: number,
        currentUser: AuthenticatedUser
    ): Promise<string> {
        return this.dataSource.transaction(async manager => {
            const repository = manager.getRepository(Slots);

            const slot = await this.lockExistingSlot(
                manager,
                id,
                currentUser
            );

            validateAvailabilityDate(slot.slotDate);

            const used = await this.getUsedSlotIds(manager, [id]);

            if (used.has(id)) {
                throw new ConflictException(
                    'This Slot Has Appointment History and Cannot Be Deleted'
                );
            }

            if (slot.status !== SlotStatus.AVAILABLE) {
                throw new ConflictException(
                    'Only Available Slots Without Appointments Can Be Deleted'
                );
            }

            await repository.remove(slot);

            return 'Slot Deleted Successfully';
        });
    }
}