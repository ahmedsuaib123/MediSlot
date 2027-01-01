import {
  Injectable,
  BadRequestException,
  NotFoundException,
  ConflictException,
  ForbiddenException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import {
  DataSource,
  Repository,
  ILike,
  QueryFailedError,
} from 'typeorm';
import type { FindOptionsSelect } from 'typeorm';
import * as bcrypt from 'bcrypt';
import { readFile } from 'node:fs/promises';
import { join } from 'node:path';
import { Doctors } from './entities/doctors.entity.js';
import { CreateDoctorDto } from './dtos/create-doctor.dto.js';
import { UpdateDoctorDto } from './dtos/update-doctor.dto.js';
import { UserRole, Users } from '../users/entities/users.entity.js';
import { UsersService } from '../users/users.service.js';
import { Login } from '../auth/entities/login.entity.js';
import { EmailService } from '../email/email.service.js';
import { OtpPurpose } from '../email/entities/email-otp.entity.js';

type AuthenticatedUser = {
  id: number;
  email: string;
  role: UserRole;
};

@Injectable()
export class DoctorsService {
  constructor(
    @InjectRepository(Doctors)
    private readonly doctorRepo: Repository<Doctors>,
    @InjectRepository(Users)
    private readonly userRepo: Repository<Users>,
    private readonly dataSource: DataSource,
    private readonly emailService: EmailService,
    private readonly usersService: UsersService,
  ) {}

  private readonly publicDoctorSelect: FindOptionsSelect<Doctors> = {
    doctorid: true,
    specialization: true,
    consultationFee: true,
    experienceYear: true,
    user: {
      userid: true,
      fullname: true,
      profilePicture: true,
    },
  };

  private readonly publicUserCondition = {
    role: UserRole.DOCTOR,
    isActive: true,
    isEmailVerified: true,
  };

  // Convert Doctor Information into Public Response
  private toPublicDoctor(doctor: Doctors) {
    return {
      doctorid: doctor.doctorid,
      userid: doctor.user.userid,
      fullname: doctor.user.fullname,
      specialization: doctor.specialization,
      consultationFee: Number(doctor.consultationFee),
      experienceYear: doctor.experienceYear,
      profilePictureUrl: doctor.user.profilePicture
        ? `/doctors/${doctor.doctorid}/profile-picture`
        : null,
    };
  }

  // CREATE DOCTOR
  async createDoctor(doctor: CreateDoctorDto) {
    const email = doctor.email.trim().toLowerCase();

    const existingUser = await this.userRepo.findOne({
      where: { email },
    });

    if (existingUser) {
      throw new ConflictException('Email already registered');
    }

    const hashedPassword = await bcrypt.hash(doctor.password, 10);

    const result = await this.dataSource
      .transaction(async (manager) => {
        const userRepo = manager.getRepository(Users);
        const doctorRepo = manager.getRepository(Doctors);

        const newUser = userRepo.create({
          fullname: doctor.fullname,
          email,
          contact: doctor.contact,
          age: doctor.age,
          gender: doctor.gender,
          bloodgroup: doctor.bloodgroup,
          role: UserRole.DOCTOR,
          isActive: true,
          isEmailVerified: false,
          profilePicture: null,
        });

        const savedUser = await userRepo.save(newUser);

        // Save Login Credentials
        await manager.insert(Login, {
          userid: savedUser.userid,
          email: savedUser.email,
          password_hash: hashedPassword,
        });

        // Create Doctor Profile
        const newDoctor = doctorRepo.create({
          specialization: doctor.specialization,
          consultationFee: doctor.consultationFee,
          experienceYear: doctor.experienceYear,
          user: savedUser,
        });

        const savedDoctor = await doctorRepo.save(newDoctor);

        return {
          message:
            'Doctor Created Successfully. Email verification is required.',
          data: {
            user: {
              userid: savedUser.userid,
              fullname: savedUser.fullname,
              email: savedUser.email,
              contact: savedUser.contact,
              role: savedUser.role,
              isActive: savedUser.isActive,
              isEmailVerified: savedUser.isEmailVerified,
            },
            doctor: {
              doctorid: savedDoctor.doctorid,
              specialization: savedDoctor.specialization,
              consultationFee: Number(savedDoctor.consultationFee),
              experienceYear: savedDoctor.experienceYear,
            },
          },
        };
      })
      .catch((error: unknown) => {
        if (error instanceof QueryFailedError) {
          const driverError = error.driverError as {
            code?: string;
          };

          if (driverError.code === '23505') {
            throw new ConflictException('Email already registered');
          }
        }

        throw error;
      });

    await this.emailService.generateAndSendOtp(
      result.data.user.email,
      OtpPurpose.EMAIL_VERIFICATION,
    );

    return result;
  }

  // GET ALL PUBLIC DOCTORS
  async getAllDoctors() {
    const doctors = await this.doctorRepo.find({
      where: {
        user: this.publicUserCondition,
      },
      relations: { user: true },
      select: this.publicDoctorSelect,
      order: { doctorid: 'ASC' },
    });

    return doctors.map(doctor => this.toPublicDoctor(doctor));
  }

  // GET DOCTOR BY ID — ADMIN ONLY
  async getDoctorById(id: number): Promise<Doctors> {
    const doctor = await this.doctorRepo.findOne({
      where: {
        doctorid: id,
        user: { role: UserRole.DOCTOR },
      },
      relations: { user: true },
      select: {
        doctorid: true,
        specialization: true,
        consultationFee: true,
        experienceYear: true,
        created_at: true,
        updated_at: true,
        user: {
          userid: true,
          fullname: true,
          email: true,
          contact: true,
          isActive: true,
          isEmailVerified: true,
        },
      },
    });

    if (!doctor) {
      throw new NotFoundException('Doctor Not Found');
    }

    return doctor;
  }

  // SEARCH DOCTOR BY NAME
  async getDoctorByName(name: string) {
    const doctors = await this.doctorRepo.find({
      where: {
        user: {
          ...this.publicUserCondition,
          fullname: ILike(`%${name}%`),
        },
      },
      relations: { user: true },
      select: this.publicDoctorSelect,
    });

    return doctors.map(doctor => this.toPublicDoctor(doctor));
  }

  // SEARCH DOCTOR BY SPECIALIZATION
  async getDoctorBySpecialization(specialization: string) {
    const doctors = await this.doctorRepo.find({
      where: {
        specialization: ILike(`%${specialization}%`),
        user: this.publicUserCondition,
      },
      relations: { user: true },
      select: this.publicDoctorSelect,
    });

    return doctors.map(doctor => this.toPublicDoctor(doctor));
  }

  // FIND ACTIVE AND VERIFIED DOCTOR
  private async findPublicDoctor(id: number) {
    const doctor = await this.doctorRepo.findOne({
      where: {
        doctorid: id,
        user: this.publicUserCondition,
      },
      relations: { user: true },
      select: this.publicDoctorSelect,
    });

    if (!doctor) {
      throw new NotFoundException('Doctor Not Found');
    }

    return doctor;
  }

  // GET PUBLIC DOCTOR DETAILS
  async getPublicDoctorById(id: number) {
    const doctor = await this.findPublicDoctor(id);

    return this.toPublicDoctor(doctor);
  }

  // GET PUBLIC DOCTOR PROFILE PICTURE
  async getPublicDoctorProfilePicture(id: number) {
    const doctor = await this.findPublicDoctor(id);
    const profilePicture = doctor.user.profilePicture;

    if (!profilePicture) {
      throw new NotFoundException('Profile Picture Not Found');
    }

    if (!/^profiles\/[a-f0-9-]{36}\.(jpg|png|webp)$/.test(profilePicture)) {
      throw new NotFoundException('Profile Picture Not Found');
    }

    const filePath = join(process.cwd(), 'uploads', profilePicture);

    let buffer: Buffer;

    try {
      buffer = await readFile(filePath);
    } catch (error) {
      if ((error as NodeJS.ErrnoException).code === 'ENOENT') {
        throw new NotFoundException('Profile Picture Not Found');
      }

      throw error;
    }

    const contentType = profilePicture.endsWith('.jpg')
      ? 'image/jpeg'
      : profilePicture.endsWith('.png')
        ? 'image/png'
        : 'image/webp';

    return {
      buffer,
      contentType,
    };
  }

  // UPDATE DOCTOR
  async updateDoctor(
    id: number,
    doctor: UpdateDoctorDto,
    currentUser: AuthenticatedUser,
  ) {
    if (Object.keys(doctor).length === 0) {
      throw new BadRequestException(
        'At least one field is required for update',
      );
    }

    const existingDoctor = await this.doctorRepo.findOne({
      where: { doctorid: id },
      relations: { user: true },
    });

    if (!existingDoctor) {
      throw new NotFoundException('Doctor Not Found');
    }

    if (currentUser.role === UserRole.DOCTOR) {
      if (existingDoctor.user.userid !== currentUser.id) {
        throw new ForbiddenException(
          'You Cannot Update Another Doctor Profile',
        );
      }
    } else if (currentUser.role !== UserRole.ADMIN) {
      throw new ForbiddenException(
        'You Are Not Allowed To Update Doctor Profiles',
      );
    }

    if (doctor.specialization !== undefined) {
      existingDoctor.specialization = doctor.specialization;
    }

    if (doctor.consultationFee !== undefined) {
      existingDoctor.consultationFee = doctor.consultationFee;
    }

    if (doctor.experienceYear !== undefined) {
      existingDoctor.experienceYear = doctor.experienceYear;
    }

    const updatedDoctor = await this.doctorRepo.save(existingDoctor);

    return {
      message: 'Doctor Updated Successfully',
      data: {
        doctorid: updatedDoctor.doctorid,
        specialization: updatedDoctor.specialization,
        consultationFee: Number(updatedDoctor.consultationFee),
        experienceYear: updatedDoctor.experienceYear,
      },
    };
  }

  // DELETE DOCTOR — CENTRAL ACCOUNT DELETION POLICY
  async deleteDoctor(
    id: number,
    currentUser: AuthenticatedUser,
  ) {
    if (currentUser.role !== UserRole.ADMIN) {
      throw new ForbiddenException(
        'Only administrators can delete doctors',
      );
    }

    const doctor = await this.getDoctorById(id);

    // Reuse Existing 30-Day Account Deletion Policy
    const result = await this.usersService.permanentlyDeleteUser(
      doctor.user.userid,
      currentUser.id,
      currentUser.role,
    );

    return {
      message: result.message,
      data: {
        ...result.data,
        doctorid: id,
        userDeactivated: true,
      },
    };
  }
}