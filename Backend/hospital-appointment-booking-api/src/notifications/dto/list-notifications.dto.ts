import { Type } from 'class-transformer';
import { ApiPropertyOptional } from '@nestjs/swagger';
import {
    IsOptional,
    IsInt,
    Min,
    Max,
    IsIn,
    IsEnum,
} from 'class-validator';
import { NotificationType } from '../entities/notifications.entity.js';

export class ListNotificationsDto {
    @ApiPropertyOptional({ default: 1, minimum: 1, maximum: 10000 })
    @IsOptional()
    @Type(() => Number)
    @IsInt()
    @Min(1)
    @Max(10000)
    page?: number;

    @ApiPropertyOptional({ default: 30, minimum: 1, maximum: 100 })
    @IsOptional()
    @Type(() => Number)
    @IsInt()
    @Min(1)
    @Max(100)
    limit?: number;

    @ApiPropertyOptional({ enum: ['all', 'unread'], default: 'all' })
    @IsOptional()
    @IsIn(['all', 'unread'])
    filter?: 'all' | 'unread';

    @ApiPropertyOptional({ enum: NotificationType })
    @IsOptional()
    @IsEnum(NotificationType)
    type?: NotificationType;
}