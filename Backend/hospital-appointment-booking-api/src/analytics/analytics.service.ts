import { ForbiddenException, Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { And, Between, LessThan, MoreThanOrEqual, Repository } from 'typeorm';
import type { FindOptionsWhere } from 'typeorm';
import { Appointments, AppointmentStatus } from '../appointments/entities/appointments.entity.js';
import { UserRole, Users } from '../users/entities/users.entity.js';
import type { CurrentUser } from '../patients/patients.service.js';

@Injectable()
export class AnalyticsService {
    constructor(
        @InjectRepository(Appointments)
        private readonly appointmentRepo: Repository<Appointments>,
        @InjectRepository(Users)
        private readonly userRepo: Repository<Users>,
    ) {}

    // Get today's date in Bangladesh
    private today() {
        const parts = new Intl.DateTimeFormat('en-GB', {
            timeZone: 'Asia/Dhaka',
            year: 'numeric',
            month: '2-digit',
            day: '2-digit',
        }).formatToParts(new Date());

        const part = (type: string) =>
            parts.find(p => p.type === type)!.value;

        return `${part('year')}-${part('month')}-${part('day')}`;
    }

    // Add days to a date
    private addDays(date: string, days: number) {
        const value = new Date(date + 'T00:00:00Z');
        value.setUTCDate(value.getUTCDate() + days);
        return value.toISOString().slice(0, 10);
    }

    // Get the last six calendar months
    private months(today: string) {
        const [year, month] = today.split('-').map(Number);

        return Array.from({ length: 6 }, (_, i) => {
            const date = new Date(Date.UTC(year, month - 6 + i, 1));
            const next = new Date(Date.UTC(year, month - 5 + i, 1));

            return {
                label: date.toLocaleDateString('en-GB', {
                    month: 'short',
                    year: '2-digit',
                    timeZone: 'UTC',
                }),
                start: date.toISOString().slice(0, 10),
                next: next.toISOString().slice(0, 10),
            };
        });
    }

    async getDashboard(user: CurrentUser) {
        let scope: FindOptionsWhere<Appointments>;

        // Role-based appointment access
        if (user.role === UserRole.ADMIN) {
            scope = {};
        } else if (user.role === UserRole.DOCTOR) {
            scope = {
                slot: {
                    doctor: {
                        user: { userid: user.id },
                    },
                },
            };
        } else if (user.role === UserRole.PATIENT) {
            scope = {
                patient: {
                    user: { userid: user.id },
                },
            };
        } else {
            throw new ForbiddenException('Access denied');
        }

        // Chart 1: Appointment status distribution
        const statuses = await Promise.all(
            Object.values(AppointmentStatus).map(async status => ({
                status,
                count: await this.appointmentRepo.countBy({
                    ...scope,
                    status,
                }),
            })),
        );

        const today = this.today();

        // Admin Chart 2: Registration trend
        if (user.role === UserRole.ADMIN) {
            const trend = await Promise.all(
                this.months(today).map(async month => {
                    const range = And(
                        MoreThanOrEqual(
                            new Date(month.start + 'T00:00:00+06:00'),
                        ),
                        LessThan(
                            new Date(month.next + 'T00:00:00+06:00'),
                        ),
                    );

                    const [patients, doctors] = await Promise.all([
                        this.userRepo.countBy({
                            role: UserRole.PATIENT,
                            created_at: range,
                        }),
                        this.userRepo.countBy({
                            role: UserRole.DOCTOR,
                            created_at: range,
                        }),
                    ]);

                    return {
                        label: month.label,
                        patients,
                        doctors,
                    };
                }),
            );

            return { role: user.role, statuses, trend };
        }

        // Doctor Chart 2: Upcoming seven days
        if (user.role === UserRole.DOCTOR) {
            const trend = await Promise.all(
                Array.from({ length: 7 }, async (_, i) => {
                    const date = this.addDays(today, i);

                    return {
                        label: date.slice(5),
                        appointments: await this.appointmentRepo.countBy({
                            status: AppointmentStatus.BOOKED,
                            slot: {
                                doctor: {
                                    user: { userid: user.id },
                                },
                                slotDate: date,
                            },
                        }),
                    };
                }),
            );

            return { role: user.role, statuses, trend };
        }

        // Patient Chart 2: Monthly appointment history
        const trend = await Promise.all(
            this.months(today).map(async month => {
                const end = this.addDays(month.next, -1);

                return {
                    label: month.label,
                    appointments: await this.appointmentRepo.countBy({
                        ...scope,
                        slot: {
                            slotDate: Between(
                                month.start,
                                end > today ? today : end,
                            ),
                        },
                    }),
                };
            }),
        );

        return { role: user.role, statuses, trend };
    }
}