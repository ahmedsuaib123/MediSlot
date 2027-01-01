import {
  Column,
  CreateDateColumn,
  Entity,
  Index,
  PrimaryGeneratedColumn,
  UpdateDateColumn,
} from 'typeorm';

export enum UserRole {
  ADMIN = 'ADMIN',
  DOCTOR = 'DOCTOR',
  PATIENT = 'PATIENT',
}

export enum BloodGroup {
  A_POSITIVE = 'A+',
  A_NEGATIVE = 'A-',
  B_POSITIVE = 'B+',
  B_NEGATIVE = 'B-',
  AB_POSITIVE = 'AB+',
  AB_NEGATIVE = 'AB-',
  O_POSITIVE = 'O+',
  O_NEGATIVE = 'O-',
}

export enum Gender {
  MALE = 'male',
  FEMALE = 'female',
  OTHERS = 'others',
}

@Entity('users')
@Index('UQ_users_single_admin', ['role'], {
  unique: true,
  where: `"role" = 'ADMIN'`,
})
export class Users {
  @PrimaryGeneratedColumn()
  userid: number;

  @Column({
    type: 'varchar',
    length: 150,
  })
  fullname: string;

  @Column({
    type: 'varchar',
    length: 150,
    unique: true,
  })
  email: string;

  @Column({
    type: 'varchar',
    length: 20,
  })
  contact: string;

  @Column({
    type: 'int',
    nullable: true,
  })
  age: number | null;

  @Column({
    type: 'enum',
    enum: Gender,
    nullable: true,
  })
  gender: Gender | null;

  @Column({
    type: 'enum',
    enum: BloodGroup,
    nullable: true,
  })
  bloodgroup: BloodGroup | null;

  @Column({
    name: 'profile_picture',
    type: 'varchar',
    length: 255,
    nullable: true,
  })
  profilePicture: string | null;

  @Column({
    type: 'enum',
    enum: UserRole,
  })
  role: UserRole;

  @Column({
    type: 'boolean',
    default: true,
  })
  isActive: boolean;

  @Column({
    name: 'is_email_verified',
    type: 'boolean',
    default: true,
  })
  isEmailVerified: boolean;

  @Column({
    name: 'deactivated_at',
    type: 'timestamp',
    nullable: true,
  })
  deactivatedAt: Date | null;

  @Column({
    name: 'token_version',
    type: 'int',
    default: 0,
  })
  tokenVersion: number;

  @CreateDateColumn({
    name: 'created_at',
    type: 'timestamp',
  })
  created_at: Date;

  @UpdateDateColumn({
    name: 'updated_at',
    type: 'timestamp',
  })
  updated_at: Date;
}