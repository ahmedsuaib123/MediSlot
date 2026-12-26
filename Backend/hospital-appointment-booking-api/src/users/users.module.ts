import { Module } from '@nestjs/common';
import { UsersService } from './users.service.js';
import { UsersController } from './users.controller.js';
import { TypeOrmModule } from '@nestjs/typeorm';
import { MulterModule } from '@nestjs/platform-express';
import { Users } from './entities/users.entity.js';
import { Doctors } from '../doctors/entities/doctors.entity.js';

@Module({
  imports: [
    TypeOrmModule.forFeature([Users, Doctors]),

    MulterModule.register({
      limits: {
        fileSize: 2 * 1024 * 1024,
        files: 1,
      },
    }),
  ],
  controllers: [UsersController],
  providers: [UsersService],
  exports: [UsersService],
})
export class UsersModule {}