import { Controller, Get } from '@nestjs/common';
import { ApiTags, ApiOperation, ApiResponse } from '@nestjs/swagger';
import { HealthService } from './health.service';

@ApiTags('health')
@Controller('health')
export class HealthController {
  constructor(private healthService: HealthService) {}

  @Get()
  @ApiOperation({ summary: 'Verificar saúde geral da aplicação' })
  @ApiResponse({ status: 200, description: 'Aplicação saudável' })
  @ApiResponse({ status: 503, description: 'Aplicação com problemas' })
  check() {
    return this.healthService.check();
  }

  @Get('database')
  @ApiOperation({ summary: 'Verificar conexão com o banco de dados' })
  @ApiResponse({ status: 200, description: 'Database conectado' })
  @ApiResponse({ status: 503, description: 'Database com problemas' })
  checkDatabase() {
    return this.healthService.checkDatabase();
  }

  @Get('memory')
  @ApiOperation({ summary: 'Verificar uso de memória' })
  @ApiResponse({ status: 200, description: 'Memória OK' })
  @ApiResponse({ status: 503, description: 'Memória alta' })
  checkMemory() {
    return this.healthService.checkMemory();
  }
}
