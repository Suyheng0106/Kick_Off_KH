import { Controller, Get } from '@nestjs/common';
import { ApiOkResponse, ApiOperation, ApiTags } from '@nestjs/swagger';
import { AppService } from './app.service';

@ApiTags('Health')
@Controller()
export class AppController {
  constructor(private readonly appService: AppService) {}

  @Get('health')
  @ApiOperation({ summary: 'Check API health status' })
  @ApiOkResponse({
    description: 'API is up and running',
    schema: {
      example: { status: 'ok', service: 'kickoff-kh-api' },
    },
  })
  getHealth() {
    return this.appService.getHealth();
  }
}
