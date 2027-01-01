import {
    ArrayMaxSize,
    ArrayUnique,
    IsArray,
    IsDateString,
    IsString,
    Matches
} from 'class-validator';
import { ApiProperty } from '@nestjs/swagger';

export class SaveAvailabilityDto {
    @ApiProperty({
        example: '2027-01-10',
        description: 'Selected availability date'
    })
    @IsString()
    @Matches(/^\d{4}-\d{2}-\d{2}$/)
    @IsDateString({ strict: true })
    slotDate: string;

    @ApiProperty({
        type: [String],
        example: ['08:00', '08:30', '10:00', '10:30'],
        description: 'Selected 30-minute slot start times'
    })
    @IsArray()
    @ArrayMaxSize(28)
    @ArrayUnique()
    @IsString({ each: true })
    @Matches(/^([01]\d|2[0-3]):(00|30)$/, { each: true })
    startTimes: string[];
}