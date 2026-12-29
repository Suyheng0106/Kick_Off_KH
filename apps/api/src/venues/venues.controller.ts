import {
  Body,
  Controller,
  FileTypeValidator,
  Get,
  MaxFileSizeValidator,
  Param,
  ParseFilePipe,
  Patch,
  Post,
  Query,
  UploadedFile,
  UseGuards,
  UseInterceptors,
} from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import {
  ApiBearerAuth,
  ApiBody,
  ApiConsumes,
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
import { CreateVenueDto } from './dto/create-venue.dto';
import { QueryVenuesDto } from './dto/query-venues.dto';
import { UpdateVenueDto } from './dto/update-venue.dto';
import { VenuesService } from './venues.service';

@ApiTags('Venues')
@Controller()
export class VenuesController {
  constructor(private readonly venuesService: VenuesService) {}

  @Get('venues')
  @ApiOperation({ summary: 'List venues with optional district and search filter' })
  @ApiOkResponse({ description: 'List of venues with photos and active pitches' })
  findAll(@Query() query: QueryVenuesDto) {
    return this.venuesService.findAll(query);
  }

  @Get('venues/:id')
  @ApiOperation({ summary: 'Get venue details by ID' })
  @ApiOkResponse({ description: 'Venue details' })
  @ApiNotFoundResponse({ description: 'Venue not found' })
  findOne(@Param('id') id: string) {
    return this.venuesService.findOne(id);
  }

  @Get('owner/venues')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(Role.OWNER)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'List venues owned by the logged-in owner' })
  @ApiOkResponse({ description: 'Owner venues list' })
  findMyVenues(@CurrentUser() user: AuthenticatedUser) {
    return this.venuesService.findByOwner(user.id);
  }

  @Post('owner/venues')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(Role.OWNER)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Create a new venue (Owner only)' })
  @ApiCreatedResponse({ description: 'Venue created' })
  @ApiForbiddenResponse({ description: 'Requires OWNER role' })
  create(
    @CurrentUser() user: AuthenticatedUser,
    @Body() dto: CreateVenueDto,
  ) {
    return this.venuesService.create(user.id, dto);
  }

  @Patch('owner/venues/:id')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(Role.OWNER)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Update a venue you own (Owner only)' })
  @ApiOkResponse({ description: 'Venue updated' })
  @ApiForbiddenResponse({ description: 'Not an owner or does not own this venue' })
  @ApiNotFoundResponse({ description: 'Venue not found' })
  update(
    @CurrentUser() user: AuthenticatedUser,
    @Param('id') id: string,
    @Body() dto: UpdateVenueDto,
  ) {
    return this.venuesService.update(user.id, id, dto);
  }

  @Post('owner/venues/:id/photos')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(Role.OWNER)
  @UseInterceptors(
    FileInterceptor('file', {
      limits: { fileSize: 5 * 1024 * 1024 }, // 5 MB max in memory
    }),
  )
  @ApiBearerAuth()
  @ApiConsumes('multipart/form-data')
  @ApiBody({
    schema: {
      type: 'object',
      required: ['file'],
      properties: {
        file: {
          type: 'string',
          format: 'binary',
          description: 'Venue photo (JPEG, PNG, or WebP, max 5 MB)',
        },
      },
    },
  })
  @ApiOperation({ summary: 'Upload a photo for a venue you own (Owner only)' })
  @ApiCreatedResponse({ description: 'Photo uploaded and attached to venue' })
  @ApiForbiddenResponse({ description: 'Not an owner or does not own this venue' })
  @ApiNotFoundResponse({ description: 'Venue not found' })
  uploadPhoto(
    @CurrentUser() user: AuthenticatedUser,
    @Param('id') id: string,
    @UploadedFile(
      new ParseFilePipe({
        validators: [
          new MaxFileSizeValidator({ maxSize: 5 * 1024 * 1024 }),
          new FileTypeValidator({ fileType: /^image\/(jpeg|png|webp)$/ }),
        ],
      }),
    )
    file: Express.Multer.File,
  ) {
    return this.venuesService.addPhoto(user.id, id, file.buffer);
  }
}
