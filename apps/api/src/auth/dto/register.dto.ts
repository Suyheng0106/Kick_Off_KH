import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { Role } from '@prisma/client';
import {
  IsEnum,
  IsNotEmpty,
  IsOptional,
  IsString,
  Matches,
  MaxLength,
  MinLength,
} from 'class-validator';

export class RegisterDto {
  @ApiProperty({ example: 'Vannak Sok' })
  @IsString()
  @IsNotEmpty()
  @MinLength(2)
  @MaxLength(80)
  name: string;

  @ApiProperty({
    example: '012999888',
    description: 'Cambodian phone number starting with 0 (8-10 digits)',
  })
  @IsString()
  @Matches(/^0\d{7,9}$/, {
    message: 'phone must be a valid Cambodian phone number (e.g. 012345678)',
  })
  phone: string;

  @ApiProperty({ example: 'secret123', minLength: 6 })
  @IsString()
  @MinLength(6)
  @MaxLength(72)
  password: string;

  @ApiPropertyOptional({ enum: Role, default: Role.PLAYER })
  @IsOptional()
  @IsEnum(Role)
  role?: Role;
}
