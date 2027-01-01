import { IsArray, ArrayMaxSize, IsString, Matches } from 'class-validator';
import { ApiProperty } from '@nestjs/swagger';

export class MarkNotificationsReadDto {
    @ApiProperty({
        type: [String],
        example: ['1:BOOKED', '2:CANCELLED'],
        maxItems: 30,
    })
    @IsArray()
    @ArrayMaxSize(30)
    @IsString({ each: true })
    @Matches(/^\d{1,10}:(BOOKED|COMPLETED|CANCELLED|NO_SHOW)$/, {
        each: true,
        message: 'Invalid notification selection',
    })
    keys: string[];
}