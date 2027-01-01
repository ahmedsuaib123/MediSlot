import { Type, Transform } from 'class-transformer';
import {
  IsEnum,
  IsInt,
  IsNotEmpty,
  IsString,
  MaxLength,
  Min,
  Max,
} from 'class-validator';
import { ApiProperty } from '@nestjs/swagger';
import { BloodGroup } from '../../users/entities/users.entity.js';

export class CreatePatientDto {
  @ApiProperty({
    description: 'ID of the existing user account',
    example: 1,
    minimum: 1,
    maximum: 2147483647,
  })
  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(2147483647)
  userId: number;

  @ApiProperty({
    description: 'Patient blood group',
    enum: BloodGroup,
    example: BloodGroup.O_POSITIVE,
  })
  @IsEnum(BloodGroup)
  bloodGroup: BloodGroup;

  @ApiProperty({
    description: 'Patient residential address',
    example: 'Dhanmondi, Dhaka, Bangladesh',
    maxLength: 1000,
  })
  @Transform(({ value }) =>
    typeof value === 'string' ? value.trim() : value,
  )
  @IsString()
  @IsNotEmpty()
  @MaxLength(1000)
  address: string;

  @ApiProperty({
    description: 'Patient emergency contact number',
    example: '01712345678',
    maxLength: 20,
  })
  @Transform(({ value }) =>
    typeof value === 'string' ? value.trim() : value,
  )
  @IsString()
  @IsNotEmpty()
  @MaxLength(20)
  emergencyContact: string;
}