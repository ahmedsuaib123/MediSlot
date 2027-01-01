import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';

import { Slots } from './entities/slots.entity.js';
import { Doctors } from '../doctors/entities/doctors.entity.js';
import { UserRole } from '../users/entities/users.entity.js';
import {
    validateDate,
    getDhakaToday
} from './availability.rules.js';

@Injectable()
export class AdminAvailabilityService {
    constructor(
        @InjectRepository(Slots)
        private readonly slotRepo: Repository<Slots>,

        @InjectRepository(Doctors)
        private readonly doctorRepo: Repository<Doctors>
    ) {}

    async getAvailability(date: string) {
        validateDate(date);

        const [doctors, slots] = await Promise.all([
            // Get All Doctor Profiles
            this.doctorRepo.find({
                where: {
                    user: { role: UserRole.DOCTOR }
                },
                relations: { user: true },
                select: {
                    doctorid: true,
                    specialization: true,
                    user: {
                        userid: true,
                        fullname: true,
                        isActive: true,
                        isEmailVerified: true
                    }
                },
                order: { doctorid: 'ASC' }
            }),

            // Get Selected Date Slots
            this.slotRepo.find({
                where: { slotDate: date },
                relations: { doctor: true },
                select: {
                    slotid: true,
                    slotDate: true,
                    start_time: true,
                    end_time: true,
                    status: true,
                    doctor: {
                        doctorid: true
                    }
                },
                order: { start_time: 'ASC' }
            })
        ]);

        const grouped = new Map<number, Slots[]>();

        for (const slot of slots) {
            const doctorId = slot.doctor.doctorid;
            const items = grouped.get(doctorId) ?? [];

            items.push(slot);
            grouped.set(doctorId, items);
        }

        return {
            slotDate: date,
            today: getDhakaToday(),

            doctors: doctors.map(doctor => ({
                doctorid: doctor.doctorid,
                fullname: doctor.user.fullname,
                specialization: doctor.specialization,
                isActive: doctor.user.isActive,
                isEmailVerified: doctor.user.isEmailVerified,

                slots: (grouped.get(doctor.doctorid) ?? []).map(
                    slot => ({
                        slotid: slot.slotid,
                        start_time: slot.start_time,
                        end_time: slot.end_time,
                        status: slot.status
                    })
                )
            }))
        };
    }
}