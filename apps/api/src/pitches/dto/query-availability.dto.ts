import { ApiProperty } from '@nestjs/swagger';
import { IsString, Matches } from 'class-validator';

export class QueryAvailabilityDto {
  @ApiProperty({
    example: '2026-12-30',
    description: 'Date in YYYY-MM-DD format (Cambodia time, UTC+7)',
  })
  @IsString()
  @Matches(/^\d{4}-\d{2}-\d{2}$/, {
    message: 'date must be in YYYY-MM-DD format',
  })
  date: string;
}
