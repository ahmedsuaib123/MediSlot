import { ApiProperty } from '@nestjs/swagger';
import {
    IsArray,
    ArrayNotEmpty,
    ArrayMaxSize,
    ArrayUnique,
    IsInt,
    Min,
} from 'class-validator';

export class MarkInboxNotificationsReadDto {
    @ApiProperty({
        type: [Number],
        example: [1, 2],
        maxItems: 100,
    })
    @IsArray()
    @ArrayNotEmpty()
    @ArrayMaxSize(100)
    @ArrayUnique()
    @IsInt({ each: true })
    @Min(1, { each: true })
    ids: number[];
}