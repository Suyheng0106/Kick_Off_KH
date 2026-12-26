import { ApiProperty } from '@nestjs/swagger';
import { IsNotEmpty, IsString, Matches, MinLength } from 'class-validator';

export class LoginDto {
  @ApiProperty({ example: '098765432' })
  @IsString()
  @Matches(/^0\d{7,9}$/, {
    message: 'phone must be a valid Cambodian phone number (e.g. 098765432)',
  })
  phone: string;

  @ApiProperty({ example: 'password123' })
  @IsString()
  @IsNotEmpty()
  @MinLength(6)
  password: string;
}
