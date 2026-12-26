import {
  Injectable,
  ConflictException,
  NotFoundException,
  BadRequestException,
  ForbiddenException,
  FileTypeValidator,
} from '@nestjs/common';

import { InjectRepository } from '@nestjs/typeorm';

import {
  Repository,
  DataSource,
  QueryFailedError,
} from 'typeorm';

import * as bcrypt from 'bcrypt';

import { randomUUID } from 'node:crypto';

import {
  mkdir,
  writeFile,
  readFile,
  rm,
} from 'node:fs/promises';

import { join } from 'node:path';

import type { Express } from 'express';

import {
  Cron,
  CronExpression,
} from '@nestjs/schedule';

import {
  Users,
  UserRole,
} from './entities/users.entity.js';

import { Login } from '../auth/entities/login.entity.js';

import { Doctors } from '../doctors/entities/doctors.entity.js';
import { Patients } from '../patients/entities/patients.entity.js';
import { Slots } from '../slots/entities/slots.entity.js';
import { Appointments } from '../appointments/entities/appointments.entity.js';

import { CreateUserDto } from './dtos/create-user.dto.js';
import { UpdateUserDto } from './dtos/update-user.dto.js';

const ACCOUNT_DELETION_WAIT_DAYS = 30;

const ACCOUNT_DELETION_WAIT_MS =
  ACCOUNT_DELETION_WAIT_DAYS * 24 * 60 * 60 * 1000;

@Injectable()
export class UsersService {
  constructor(
    @InjectRepository(Users)
    private readonly userRepo: Repository<Users>,

    @InjectRepository(Doctors)
    private readonly doctorRepo: Repository<Doctors>,

    private readonly dataSource: DataSource,
  ) {}

  // ==========================================
  // UPLOAD PROFILE PICTURE
  // ==========================================

  async uploadProfilePicture(
    userId: number,
    file: Express.Multer.File,
  ) {
    if (
      !file ||
      !file.buffer ||
      file.buffer.length === 0
    ) {
      throw new BadRequestException(
        'Profile picture is required',
      );
    }

    if (file.buffer.length > 2 * 1024 * 1024) {
      throw new BadRequestException(
        'Image size cannot exceed 2 MB',
      );
    }

    const validator = new FileTypeValidator({
      fileType: /^image\/(jpeg|png|webp)$/,
      overrideMimeType: true,
    });

    if (!(await validator.isValid(file))) {
      throw new BadRequestException(
        'Only JPG, PNG and WebP images are allowed',
      );
    }

    const extension =
      file.mimetype === 'image/jpeg'
        ? 'jpg'
        : file.mimetype === 'image/png'
          ? 'png'
          : 'webp';

    const fileName = `${randomUUID()}.${extension}`;

    const uploadDirectory = join(
      process.cwd(),
      'uploads',
      'profiles',
    );

    const filePath = join(
      uploadDirectory,
      fileName,
    );

    const profilePicture = `profiles/${fileName}`;

    await mkdir(uploadDirectory, {
      recursive: true,
    });

    try {
      await writeFile(filePath, file.buffer, {
        flag: 'wx',
      });
    } catch (error) {
      if (
        (error as NodeJS.ErrnoException).code !==
        'EEXIST'
      ) {
        await this.removeProfilePictureFile(
          profilePicture,
        );
      }

      throw error;
    }

    let oldPicture: string | null;

    try {
      oldPicture = await this.dataSource.transaction(
        async (manager) => {
          const user = await manager.findOne(
            Users,
            {
              where: {
                userid: userId,
              },
              lock: {
                mode: 'pessimistic_write',
              },
            },
          );

          if (!user) {
            throw new NotFoundException(
              'User Not Found',
            );
          }

          if (
            !user.isActive ||
            !user.isEmailVerified
          ) {
            throw new ForbiddenException(
              'Your account is not active or verified',
            );
          }

          const previousPicture =
            user.profilePicture;

          user.profilePicture = profilePicture;

          await manager.save(Users, user);

          return previousPicture;
        },
      );
    } catch (error) {
      await this.removeProfilePictureFile(
        profilePicture,
      );

      throw error;
    }

    await this.removeProfilePictureFile(
      oldPicture,
    );

    return {
      message:
        'Profile Picture Uploaded Successfully',
      data: {
        userid: userId,
        profilePicture,
      },
    };
  }

  // ==========================================
  // GET PROFILE PICTURE
  // ==========================================

  async getProfilePicture(userId: number) {
    const user = await this.userRepo.findOne({
      where: {
        userid: userId,
      },
    });

    if (!user) {
      throw new NotFoundException(
        'User Not Found',
      );
    }

    if (
      !user.isActive ||
      !user.isEmailVerified
    ) {
      throw new ForbiddenException(
        'Your account is not active or verified',
      );
    }

    if (!user.profilePicture) {
      throw new NotFoundException(
        'Profile Picture Not Found',
      );
    }

    if (
      !/^profiles\/[a-f0-9-]{36}\.(jpg|png|webp)$/.test(
        user.profilePicture,
      )
    ) {
      throw new NotFoundException(
        'Profile Picture Not Found',
      );
    }

    const filePath = join(
      process.cwd(),
      'uploads',
      user.profilePicture,
    );

    const contentType =
      user.profilePicture.endsWith('.jpg')
        ? 'image/jpeg'
        : user.profilePicture.endsWith('.png')
          ? 'image/png'
          : 'image/webp';

    try {
      const buffer = await readFile(filePath);

      return {
        buffer,
        contentType,
      };
    } catch (error) {
      if (
        (error as NodeJS.ErrnoException).code ===
        'ENOENT'
      ) {
        throw new NotFoundException(
          'Profile Picture File Not Found',
        );
      }

      throw error;
    }
  }

  // ==========================================
  // DELETE PROFILE PICTURE
  // ==========================================

  async deleteProfilePicture(userId: number) {
    const oldPicture =
      await this.dataSource.transaction(
        async (manager) => {
          const user = await manager.findOne(
            Users,
            {
              where: {
                userid: userId,
              },
              lock: {
                mode: 'pessimistic_write',
              },
            },
          );

          if (!user) {
            throw new NotFoundException(
              'User Not Found',
            );
          }

          if (
            !user.isActive ||
            !user.isEmailVerified
          ) {
            throw new ForbiddenException(
              'Your account is not active or verified',
            );
          }

          const previousPicture =
            user.profilePicture;

          user.profilePicture = null;

          await manager.save(Users, user);

          return previousPicture;
        },
      );

    await this.removeProfilePictureFile(
      oldPicture,
    );

    return {
      message:
        'Profile Picture Deleted Successfully',
      data: {
        userid: userId,
        profilePicture: null,
      },
    };
  }

  // ==========================================
  // REMOVE PROFILE PICTURE FILE
  // ==========================================

  private async removeProfilePictureFile(
    profilePicture: string | null,
  ) {
    if (!profilePicture) {
      return;
    }

    if (
      !/^profiles\/[a-f0-9-]{36}\.(jpg|png|webp)$/.test(
        profilePicture,
      )
    ) {
      console.warn(
        'Unexpected profile picture path; file cleanup skipped.',
      );

      return;
    }

    const filePath = join(
      process.cwd(),
      'uploads',
      profilePicture,
    );

    try {
      await rm(filePath, {
        force: true,
      });
    } catch (error) {
      console.error(
        'Profile picture file removal failed:',
        error,
      );
    }
  }

  // ==========================================
  // CREATE USER
  // ==========================================

  async createUser(user: CreateUserDto) {
    const email = user.email
      .trim()
      .toLowerCase();

    try {
      const result = await this.dataSource.transaction(
        async (manager) => {
          const existingUser =
            await manager.findOne(Users, {
              where: {
                email,
              },
            });

          if (existingUser) {
            throw new ConflictException(
              'Email Already Registered',
            );
          }

          if (
            user.role === UserRole.DOCTOR &&
            (
              !user.specialization ||
              user.consultationFee === undefined ||
              user.experienceYear === undefined
            )
          ) {
            throw new BadRequestException(
              'Doctor information is required',
            );
          }

          const hashedPassword =
            await bcrypt.hash(
              user.password,
              10,
            );

          // Create user account
          const newUser = manager.create(
            Users,
            {
              fullname: user.fullname,
              email: email,
              contact: user.contact,
              age: user.age,
              gender: user.gender,
              bloodgroup: user.bloodgroup,
              profilePicture: null,
              role: user.role,
              isActive: true,
              isEmailVerified: true,
              deactivatedAt: null,
            },
          );

          const savedUser = await manager.save(
            Users,
            newUser,
          );

          // Save credentials in login table
          await manager.insert(Login, {
            userid: savedUser.userid,
            email: savedUser.email,
            password_hash: hashedPassword,
          });

          let savedDoctor: Doctors | null = null;

          // Create doctor profile
          if (user.role === UserRole.DOCTOR) {
            const doctor = manager.create(
              Doctors,
              {
                specialization:
                  user.specialization!,

                consultationFee:
                  user.consultationFee!,

                experienceYear:
                  user.experienceYear!,

                user: savedUser,
              },
            );

            savedDoctor = await manager.save(
              Doctors,
              doctor,
            );
          }

          return {
            user: {
              userid: savedUser.userid,
              fullname: savedUser.fullname,
              email: savedUser.email,
              contact: savedUser.contact,
              role: savedUser.role,

              profilePicture:
                savedUser.profilePicture ?? null,

              isActive: savedUser.isActive,

              deactivatedAt:
                savedUser.deactivatedAt,
            },

            doctor: savedDoctor
              ? {
                  doctorid:
                    savedDoctor.doctorid,

                  specialization:
                    savedDoctor.specialization,

                  consultationFee: Number(
                    savedDoctor.consultationFee,
                  ),

                  experienceYear:
                    savedDoctor.experienceYear,
                }
              : null,
          };
        },
      );

      return {
        message: 'User Created Successfully',
        data: result,
      };
    } catch (error) {
      if (
        error instanceof ConflictException ||
        error instanceof BadRequestException
      ) {
        throw error;
      }

      if (
        error instanceof QueryFailedError &&
        (error as any).driverError?.code ===
          '23505'
      ) {
        throw new ConflictException(
          'Email Already Registered',
        );
      }

      console.error(
        'USER CREATION ERROR:',
        error,
      );

      throw error;
    }
  }

  // ==========================================
  // GET ALL USERS
  // ==========================================

  async getAllUsers(
    page = 1,
    limit = 10,
    role?: UserRole,
  ) {
    if (
      !Number.isInteger(page) ||
      !Number.isInteger(limit) ||
      page < 1 ||
      limit < 1 ||
      limit > 100
    ) {
      throw new BadRequestException(
        'Invalid pagination parameters',
      );
    }

    const skip = (page - 1) * limit;

    const query = this.userRepo
      .createQueryBuilder('user')
      .select([
        'user.userid',
        'user.fullname',
        'user.email',
        'user.contact',
        'user.age',
        'user.gender',
        'user.bloodgroup',
        'user.profilePicture',
        'user.role',
        'user.isActive',
        'user.deactivatedAt',
        'user.created_at',
      ]);

    if (role) {
      if (
        !Object.values(UserRole).includes(role)
      ) {
        throw new BadRequestException(
          'Invalid user role',
        );
      }

      query.andWhere(
        'user.role = :role',
        {
          role,
        },
      );
    }

    const [users, total] = await query
      .orderBy('user.userid', 'DESC')
      .skip(skip)
      .take(limit)
      .getManyAndCount();

    return {
      message:
        'Users Retrieved Successfully',

      data: users,

      meta: {
        total,
        page,
        limit,
        totalPages: Math.ceil(
          total / limit,
        ),
      },
    };
  }

  // ==========================================
  // GET USER BY ID
  // ==========================================

  async getUserById(
    id: number,
  ): Promise<Users> {
    const user = await this.userRepo.findOne({
      where: {
        userid: id,
      },

      select: {
        userid: true,
        fullname: true,
        email: true,
        contact: true,
        age: true,
        gender: true,
        bloodgroup: true,
        profilePicture: true,
        role: true,
        isActive: true,
        isEmailVerified: true,
        deactivatedAt: true,
        created_at: true,
        updated_at: true,
      },
    });

    if (!user) {
      throw new NotFoundException(
        'User Not Found',
      );
    }

    return user;
  }

  // ==========================================
  // UPDATE USER
  // ==========================================

  async updateUser(
    id: number,
    updateData: UpdateUserDto,
    requesterId: number,
    requesterRole: UserRole,
  ) {
    const user = await this.userRepo.findOne({
      where: {
        userid: id,
      },
    });

    if (!user) {
      throw new NotFoundException(
        'User Not Found',
      );
    }

    const isAdmin =
      requesterRole === UserRole.ADMIN;

    const isOwner =
      requesterId === id;

    if (!isAdmin && !isOwner) {
      throw new ForbiddenException(
        'You cannot update this user',
      );
    }

    if (
      updateData.isActive !== undefined
    ) {
      throw new ForbiddenException(
        'Use the dedicated activate or deactivate endpoint to change account status',
      );
    }

    if (
      updateData.fullname !== undefined
    ) {
      user.fullname = updateData.fullname;
    }

    if (
      updateData.contact !== undefined
    ) {
      user.contact = updateData.contact;
    }

    const updatedUser =
      await this.userRepo.save(user);

    return {
      message: 'User Updated Successfully',

      data: {
        userid: updatedUser.userid,
        fullname: updatedUser.fullname,
        email: updatedUser.email,
        contact: updatedUser.contact,
        role: updatedUser.role,

        profilePicture:
          updatedUser.profilePicture,

        isActive:
          updatedUser.isActive,

        deactivatedAt:
          updatedUser.deactivatedAt,
      },
    };
  }

  // ==========================================
  // DEACTIVATE USER
  // ==========================================

  async deactivateUser(
    id: number,
    requesterId: number,
    requesterRole: UserRole,
  ) {
    const isAdmin =
      requesterRole === UserRole.ADMIN;

    const isPatient =
      requesterRole === UserRole.PATIENT;

    if (!isAdmin && !isPatient) {
      throw new ForbiddenException(
        'Only Admins and Patients can deactivate accounts',
      );
    }

    if (
      isAdmin &&
      id === requesterId
    ) {
      throw new ForbiddenException(
        'You cannot deactivate your own account',
      );
    }

    if (
      isPatient &&
      id !== requesterId
    ) {
      throw new ForbiddenException(
        'Patients can only deactivate their own accounts',
      );
    }

    return this.dataSource.transaction(
      async (manager) => {
        const user = await manager.findOne(
          Users,
          {
            where: {
              userid: id,
            },
            lock: {
              mode: 'pessimistic_write',
            },
          },
        );

        if (!user) {
          throw new NotFoundException(
            'User Not Found',
          );
        }

        if (user.role === UserRole.ADMIN) {
          throw new ForbiddenException(
            'Admin accounts cannot be deactivated through this endpoint',
          );
        }

        if (
          isPatient &&
          user.role !== UserRole.PATIENT
        ) {
          throw new ForbiddenException(
            'Patients can only deactivate patient accounts',
          );
        }

        if (!user.isActive) {
          throw new ConflictException(
            'User is already inactive',
          );
        }

        user.isActive = false;

        user.deactivatedAt = new Date();

        user.tokenVersion += 1;

        await manager.save(
          Users,
          user,
        );

        return {
          message:
            'User Deactivated Successfully',

          data: {
            userid: user.userid,
            isActive: user.isActive,

            deactivatedAt:
              user.deactivatedAt,
          },
        };
      },
    );
  }

  // ==========================================
  // ACTIVATE USER
  // ==========================================

  async activateUser(
    id: number,
    requesterId: number,
    requesterRole: UserRole,
  ) {
    if (
      requesterRole !== UserRole.ADMIN
    ) {
      throw new ForbiddenException(
        'Only Admin can activate users',
      );
    }

    if (id === requesterId) {
      throw new ForbiddenException(
        'You cannot change your own account status',
      );
    }

    return this.dataSource.transaction(
      async (manager) => {
        const user = await manager.findOne(
          Users,
          {
            where: {
              userid: id,
            },

            lock: {
              mode: 'pessimistic_write',
            },
          },
        );

        if (!user) {
          throw new NotFoundException(
            'User Not Found',
          );
        }

        if (
          user.role === UserRole.ADMIN
        ) {
          throw new ForbiddenException(
            'Admin accounts cannot be activated through this endpoint',
          );
        }

        if (user.isActive) {
          throw new ConflictException(
            'User is already active',
          );
        }

        if (!user.isEmailVerified) {
          throw new BadRequestException(
            'User email must be verified before account activation',
          );
        }

        user.isActive = true;

        user.deactivatedAt = null;

        user.tokenVersion += 1;

        await manager.save(
          Users,
          user,
        );

        return {
          message:
            'User Activated Successfully',

          data: {
            userid: user.userid,
            isActive: user.isActive,

            deactivatedAt:
              user.deactivatedAt,
          },
        };
      },
    );
  }

  // ==========================================
  // PERMANENTLY DELETE USER
  // ==========================================

  async permanentlyDeleteUser(
    id: number,
    requesterId: number,
    requesterRole: UserRole,
  ) {
    if (
      requesterRole !== UserRole.ADMIN
    ) {
      throw new ForbiddenException(
        'Only Admin can permanently delete users',
      );
    }

    if (
      id === requesterId
    ) {
      throw new ForbiddenException(
        'You cannot permanently delete your own account',
      );
    }

    return this.processEligibleAccountDeletion(
      id,
    );
  }

  // ==========================================
  // ACCOUNT DELETION & ANONYMIZATION
  // ==========================================

  private async processEligibleAccountDeletion(
    id: number,
  ) {
    let oldPicture: string | null = null;

    const result =
      await this.dataSource.transaction(
        async (manager) => {
          const user = await manager.findOne(
            Users,
            {
              where: {
                userid: id,
              },

              lock: {
                mode: 'pessimistic_write',
              },
            },
          );

          if (!user) {
            throw new NotFoundException(
              'User Not Found',
            );
          }

          if (
            user.role === UserRole.ADMIN
          ) {
            throw new ForbiddenException(
              'Admin accounts cannot be permanently deleted',
            );
          }

          if (
            user.isActive ||
            !user.deactivatedAt
          ) {
            throw new ConflictException(
              'Account must be deactivated before permanent deletion',
            );
          }

          const eligibleAt = new Date(
            user.deactivatedAt.getTime() +
              ACCOUNT_DELETION_WAIT_MS,
          );

          if (
            new Date() < eligibleAt
          ) {
            throw new ConflictException(
              `Account can be permanently deleted after ${eligibleAt.toISOString()}`,
            );
          }

          const patient =
            await manager.findOne(
              Patients,
              {
                where: {
                  user: {
                    userid: id,
                  },
                },
              },
            );

          const doctor =
            await manager.findOne(
              Doctors,
              {
                where: {
                  user: {
                    userid: id,
                  },
                },
              },
            );

          const appointmentCount = patient
            ? await manager.count(
                Appointments,
                {
                  where: {
                    patient: {
                      patientid:
                        patient.patientid,
                    },
                  },
                },
              )
            : 0;

          const slotCount = doctor
            ? await manager.count(
                Slots,
                {
                  where: {
                    doctor: {
                      doctorid:
                        doctor.doctorid,
                    },
                  },
                },
              )
            : 0;

          const hasHistoricalRecords =
            appointmentCount > 0 ||
            slotCount > 0;

          oldPicture = user.profilePicture;

          // Preserve historical records
          if (hasHistoricalRecords) {
            user.fullname =
              `Deleted User ${user.userid}`;

            user.email =
              `deleted-user-${user.userid}@anonymized.invalid`;

            user.contact =
              '0000000000';

            user.age = null;

            user.gender = null;

            user.bloodgroup = null;

            user.profilePicture = null;

            user.isActive = false;

            user.isEmailVerified = false;

            user.tokenVersion += 1;

            if (patient) {
              patient.address =
                'Deleted';

              patient.emergencyContact =
                '0000000000';

              await manager.save(
                Patients,
                patient,
              );
            }

            await manager.save(
              Users,
              user,
            );

            // Remove login credentials
            await manager.delete(
              Login,
              {
                userid: id,
              },
            );

            return {
              message:
                'Account anonymized successfully. Historical records have been preserved.',

              data: {
                userid: user.userid,

                anonymized: true,

                appointmentsPreserved:
                  appointmentCount,

                slotsPreserved:
                  slotCount,
              },
            };
          }

          // Delete patient profile
          if (patient) {
            await manager.remove(
              Patients,
              patient,
            );
          }

          // Delete doctor profile
          if (doctor) {
            await manager.remove(
              Doctors,
              doctor,
            );
          }

          // Login record is deleted by FK CASCADE
          await manager.remove(
            Users,
            user,
          );

          return {
            message:
              'User Permanently Deleted Successfully',

            data: {
              userid: id,
              permanentlyDeleted: true,
            },
          };
        },
      );

    await this.removeProfilePictureFile(
      oldPicture,
    );

    return result;
  }

  // ==========================================
  // AUTOMATIC INACTIVE ACCOUNT CLEANUP
  // ==========================================

  @Cron(CronExpression.EVERY_DAY_AT_2AM)
  async handleInactiveAccountCleanup() {
    console.log(
      'Starting automatic inactive account cleanup...',
    );

    const cutoffDate = new Date(
      Date.now() -
        ACCOUNT_DELETION_WAIT_MS,
    );

    const eligibleUsers =
      await this.userRepo
        .createQueryBuilder('user')
        .select('user.userid')

        .where(
          'user.isActive = :isActive',
          {
            isActive: false,
          },
        )

        .andWhere(
          'user.role != :role',
          {
            role: UserRole.ADMIN,
          },
        )

        .andWhere(
          'user.deactivatedAt IS NOT NULL',
        )

        .andWhere(
          'user.deactivatedAt <= :cutoffDate',
          {
            cutoffDate,
          },
        )

        .getMany();

    for (const user of eligibleUsers) {
      try {
        await this.processEligibleAccountDeletion(
          user.userid,
        );

        console.log(
          `Automatic cleanup completed for user ${user.userid}`,
        );
      } catch (error) {
        console.error(
          `Automatic cleanup failed for user ${user.userid}:`,
          error,
        );
      }
    }

    console.log(
      'Automatic inactive account cleanup completed.',
    );
  }
}