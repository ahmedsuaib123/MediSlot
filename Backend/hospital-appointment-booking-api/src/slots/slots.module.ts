import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';

import { SlotsController } from './slots.controller.js';
import { SlotsService } from './slots.service.js';
import { Slots } from './entities/slots.entity.js';
import { Doctors } from '../doctors/entities/doctors.entity.js';
import { Appointments } from '../appointments/entities/appointments.entity.js';
import { DoctorsModule } from '../doctors/doctors.module.js';
import { AdminAvailabilityController } from './admin-availability.controller.js';
import { AdminAvailabilityService } from './admin-availability.service.js';

@Module({
    imports: [
        TypeOrmModule.forFeature([
            Slots,
            Doctors,
            Appointments
        ]),
        DoctorsModule
    ],
    controllers: [
        SlotsController,
        AdminAvailabilityController
    ],
    providers: [
        SlotsService,
        AdminAvailabilityService
    ],
    exports: [SlotsService]
})
export class SlotsModule {}