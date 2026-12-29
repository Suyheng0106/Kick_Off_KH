import {
  Body,
  Controller,
  Get,
  Param,
  Patch,
  Post,
  Query,
  UseGuards,
} from '@nestjs/common';
import {
  ApiBadRequestResponse,
  ApiBearerAuth,
  ApiCreatedResponse,
  ApiForbiddenResponse,
  ApiNotFoundResponse,
  ApiOkResponse,
  ApiOperation,
  ApiTags,
} from '@nestjs/swagger';
import { Role } from '@prisma/client';
import {
  type AuthenticatedUser,
  CurrentUser,
} from '../common/decorators/current-user.decorator';
import { Roles } from '../common/decorators/roles.decorator';
import { JwtAuthGuard } from '../common/guards/jwt-auth.guard';
import { RolesGuard } from '../common/guards/roles.guard';
import { CreatePitchDto } from './dto/create-pitch.dto';
import { QueryAvailabilityDto } from './dto/query-availability.dto';
import { UpdatePitchDto } from './dto/update-pitch.dto';
import { PitchesService } from './pitches.service';

@ApiTags('Pitches')
@Controller()
export class PitchesController {
  constructor(private readonly pitchesService: PitchesService) {}

  @Get('pitches/:id/availability')
  @ApiOperation({
    summary: 'Get hourly available/booked slots for a pitch on a date',
  })
  @ApiOkResponse({ description: 'List of hourly slots for the requested date' })
  @ApiBadRequestResponse({ description: 'Invalid date format or calendar date' })
  @ApiNotFoundResponse({ description: 'Pitch not found or inactive' })
  getAvailability(
    @Param('id') id: string,
    @Query() query: QueryAvailabilityDto,
  ) {
    return this.pitchesService.getAvailability(id, query.date);
  }

  @Post('owner/venues/:venueId/pitches')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(Role.OWNER)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Add a pitch to a venue you own (Owner only)' })
  @ApiCreatedResponse({ description: 'Pitch created' })
  @ApiForbiddenResponse({
    description: 'Not an owner or does not own this venue',
  })
  @ApiNotFoundResponse({ description: 'Venue not found' })
  create(
    @CurrentUser() user: AuthenticatedUser,
    @Param('venueId') venueId: string,
    @Body() dto: CreatePitchDto,
  ) {
    return this.pitchesService.create(user.id, venueId, dto);
  }

  @Patch('owner/pitches/:id')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(Role.OWNER)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Update a pitch or toggle isActive (Owner only)' })
  @ApiOkResponse({ description: 'Pitch updated' })
  @ApiForbiddenResponse({
    description: 'Not an owner or does not own this pitch',
  })
  @ApiNotFoundResponse({ description: 'Pitch not found' })
  update(
    @CurrentUser() user: AuthenticatedUser,
    @Param('id') id: string,
    @Body() dto: UpdatePitchDto,
  ) {
    return this.pitchesService.update(user.id, id, dto);
  }
}
