import { ApiPropertyOptional } from '@nestjs/swagger';
import { IsOptional, IsString } from 'class-validator';

export class QueryVenuesDto {
  @ApiPropertyOptional({ example: 'Toul Kork', description: 'Filter by district' })
  @IsOptional()
  @IsString()
  district?: string;

  @ApiPropertyOptional({ example: 'Arena', description: 'Search by venue name or address' })
  @IsOptional()
  @IsString()
  q?: string;
}
