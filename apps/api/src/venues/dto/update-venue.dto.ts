import { PartialType } from '@nestjs/swagger';
import { CreateVenueDto } from './create-venue.dto';

// PartialType keeps all class-validator and Swagger rules while making every field optional
export class UpdateVenueDto extends PartialType(CreateVenueDto) {}
