import {
    IsInt,
    Min,
    IsEnum,
    IsString,
    IsNotEmpty,
    MaxLength,
    IsOptional,
    Matches,
} from 'class-validator';
import {
    NotificationType,
    NotificationPriority,
} from '../entities/notifications.entity.js';

export class CreateNotificationDto {
    @IsInt()
    @Min(1)
    recipientId: number;

    @IsEnum(NotificationType)
    type: NotificationType;

    @IsString()
    @IsNotEmpty()
    @MaxLength(150)
    title: string;

    @IsString()
    @IsNotEmpty()
    @MaxLength(1000)
    message: string;

    @IsOptional()
    @IsEnum(NotificationPriority)
    priority?: NotificationPriority;

    @IsOptional()
    @IsString()
    @MaxLength(255)
    @Matches(/^\/(?!\/)[^\s\\]*$/)
    actionUrl?: string;
}