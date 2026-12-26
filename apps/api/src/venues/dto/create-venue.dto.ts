import { ApiProperty } from '@nestjs/swagger';
import {
  IsNotEmpty,
  IsString,
  Matches,
  MaxLength,
  MinLength,
} from 'class-validator';

const TIME_24H_REGEX = /^([01]\d|2[0-3]):[0-5]\d$/;

export class CreateVenueDto {
  @ApiProperty({ example: 'BKK Premier Futsal' })
  @IsString()
  @IsNotEmpty()
  @MinLength(2)
  @MaxLength(100)
  name: string;

  @ApiProperty({ example: 'St 63, Sangkat Boeung Keng Kang 1, Phnom Penh' })
  @IsString()
  @IsNotEmpty()
  @MaxLength(200)
  address: string;

  @ApiProperty({ example: 'BKK' })
  @IsString()
  @IsNotEmpty()
  @MaxLength(60)
  district: string;

  @ApiProperty({ example: '06:00', description: 'Opening time in HH:mm (24h)' })
  @IsString()
  @Matches(TIME_24H_REGEX, { message: 'openTime must be in HH:mm format' })
  openTime: string;

  @ApiProperty({ example: '22:00', description: 'Closing time in HH:mm (24h)' })
  @IsString()
  @Matches(TIME_24H_REGEX, { message: 'closeTime must be in HH:mm format' })
  closeTime: string;
}
