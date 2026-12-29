import { ApiProperty } from '@nestjs/swagger';
import { IsISO8601, IsUUID } from 'class-validator';

export class CreateBookingDto {
  @ApiProperty({
    example: '11111111-1111-4111-8111-111111111101',
    description: 'UUID of the pitch to book',
  })
  @IsUUID()
  pitchId: string;

  @ApiProperty({
    example: '2026-12-30T12:00:00.000Z',
    description: 'Slot start time in ISO-8601 format (e.g. from availability endpoint)',
  })
  @IsISO8601({ strict: true })
  startAt: string;

  @ApiProperty({
    example: '2026-12-30T13:00:00.000Z',
    description: 'Slot end time in ISO-8601 format',
  })
  @IsISO8601({ strict: true })
  endAt: string;
}
