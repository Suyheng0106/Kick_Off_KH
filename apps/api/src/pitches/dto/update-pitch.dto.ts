import { ApiPropertyOptional, PartialType } from '@nestjs/swagger';
import { IsBoolean, IsOptional } from 'class-validator';
import { CreatePitchDto } from './create-pitch.dto';

export class UpdatePitchDto extends PartialType(CreatePitchDto) {
  @ApiPropertyOptional({
    example: true,
    description: 'Set false to soft-deactivate a pitch without deleting booking history',
  })
  @IsOptional()
  @IsBoolean()
  isActive?: boolean;
}
