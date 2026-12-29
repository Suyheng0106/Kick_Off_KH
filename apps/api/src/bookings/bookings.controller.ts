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
  ApiConflictResponse,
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
import { BookingsService } from './bookings.service';
import { CreateBookingDto } from './dto/create-booking.dto';
import { QueryMyBookingsDto } from './dto/query-my-bookings.dto';

@ApiTags('Bookings')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard, RolesGuard)
@Roles(Role.PLAYER)
@Controller('bookings')
export class BookingsController {
  constructor(private readonly bookingsService: BookingsService) {}

  @Post()
  @ApiOperation({
    summary: 'Create a booking and hold the slot for 10 minutes (Player only)',
  })
  @ApiCreatedResponse({ description: 'Booking created in PENDING status' })
  @ApiBadRequestResponse({ description: 'Invalid slot time or outside venue hours' })
  @ApiNotFoundResponse({ description: 'Pitch not found or inactive' })
  @ApiConflictResponse({ description: 'This slot was just booked' })
  create(
    @CurrentUser() user: AuthenticatedUser,
    @Body() dto: CreateBookingDto,
  ) {
    return this.bookingsService.create(user.id, dto);
  }

  @Get('me')
  @ApiOperation({ summary: 'List my upcoming or past bookings (Player only)' })
  @ApiOkResponse({ description: 'List of player bookings' })
  findMine(
    @CurrentUser() user: AuthenticatedUser,
    @Query() query: QueryMyBookingsDto,
  ) {
    return this.bookingsService.findMine(user.id, query.scope ?? 'upcoming');
  }

  @Patch(':id/cancel')
  @ApiOperation({ summary: 'Cancel one of my bookings (Player only)' })
  @ApiOkResponse({ description: 'Booking cancelled' })
  @ApiBadRequestResponse({ description: 'Past cancellation deadline or invalid status' })
  @ApiForbiddenResponse({ description: 'Not the booking owner' })
  @ApiNotFoundResponse({ description: 'Booking not found' })
  cancel(@CurrentUser() user: AuthenticatedUser, @Param('id') id: string) {
    return this.bookingsService.cancel(user.id, id);
  }
}
