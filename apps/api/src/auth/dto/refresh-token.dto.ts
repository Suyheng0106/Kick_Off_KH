import { ApiProperty } from '@nestjs/swagger';
import { IsNotEmpty, IsString } from 'class-validator';

export class RefreshTokenDto {
  @ApiProperty({
    description: 'The refresh token returned from /auth/login or /auth/register',
  })
  @IsString()
  @IsNotEmpty()
  refreshToken: string;
}
