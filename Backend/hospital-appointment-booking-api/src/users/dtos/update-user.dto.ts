import {
  IsString,
  IsNotEmpty,
  IsOptional,
  MaxLength,
  IsBoolean,
} from 'class-validator';
import { ApiPropertyOptional } from '@nestjs/swagger';

export class UpdateUserDto {
  @ApiPropertyOptional({
    example: '01712345678',
    description: 'Updated contact number',
    maxLength: 20,
  })
  @IsOptional()
  @IsString()
  @IsNotEmpty()
  @MaxLength(20)
  contact?: string;

  @ApiPropertyOptional({
    example: true,
    description: 'Activate or deactivate the user account',
  })
  @IsOptional()
  @IsBoolean()
  isActive?: boolean;
}