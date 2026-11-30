import { Controller, Get } from '@nestjs/common';
import { ApiOkResponse, ApiOperation, ApiTags } from '@nestjs/swagger';

import { AppService } from './app.service';

@ApiTags('System')
@Controller()
export class AppController {
  constructor(private readonly appService: AppService) {}

  @Get()
  @ApiOperation({ summary: 'Application welcome endpoint' })
  getHello(): string {
    return this.appService.getHello();
  }

  @Get('health')
  @ApiOperation({ summary: 'Check application liveness' })
  @ApiOkResponse({
    description: 'Application is running',
    schema: {
      example: {
        status: 'ok',
      },
    },
  })
  health(): { status: string } {
    return {
      status: 'ok',
    };
  }
}
