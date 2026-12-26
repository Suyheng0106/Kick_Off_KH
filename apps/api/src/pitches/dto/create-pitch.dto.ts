import { ApiProperty } from '@nestjs/swagger';
import { PitchType } from '@prisma/client';
import {
  IsEnum,
  IsNotEmpty,
  IsNumber,
  IsString,
  Max,
  MaxLength,
  Min,
} from 'class-validator';

export class CreatePitchDto {
  @ApiProperty({ example: 'Pitch C (5v5)' })
  @IsString()
  @IsNotEmpty()
  @MaxLength(80)
  name: string;

  @ApiProperty({ enum: PitchType, example: PitchType.FIVE })
  @IsEnum(PitchType)
  type: PitchType;

  @ApiProperty({ example: 15, description: 'Price per hour in USD' })
  @IsNumber({ maxDecimalPlaces: 2 })
  @Min(1)
  @Max(500)
  pricePerHour: number;
}
