import { Controller, Get, Post, Delete, Body, Param, UseGuards, Request } from '@nestjs/common';
import { ApiTags, ApiOperation, ApiBearerAuth, ApiResponse } from '@nestjs/swagger';
import { SimulationsService } from './simulations.service';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { CreateSimulationDto } from './dto/create-simulation.dto';

@ApiTags('simulations')
@ApiBearerAuth('JWT-auth')
@UseGuards(JwtAuthGuard)
@Controller('simulations')
export class SimulationsController {
  constructor(private simulationsService: SimulationsService) {}

  @Post()
  @ApiOperation({ summary: 'Criar uma simulação de crash de mercado' })
  @ApiResponse({ status: 201, description: 'Simulação criada' })
  async create(@Request() req: any, @Body() dto: CreateSimulationDto) {
    return this.simulationsService.createSimulation(req.user.userId, dto);
  }

  @Get()
  @ApiOperation({ summary: 'Obter todas as simulações' })
  @ApiResponse({ status: 200, description: 'Simulações recuperadas' })
  async getAll(@Request() req: any) {
    return this.simulationsService.getSimulations(req.user.userId);
  }

  @Get('compare')
  @ApiOperation({ summary: 'Comparar múltiplos cenários de crash' })
  @ApiResponse({ status: 200, description: 'Cenários comparados' })
  async compare(@Request() req: any) {
    return this.simulationsService.compareScenarios(req.user.userId);
  }

  @Get(':id')
  @ApiOperation({ summary: 'Obter uma simulação específica' })
  @ApiResponse({ status: 200, description: 'Simulação recuperada' })
  async getOne(@Param('id') id: string) {
    return this.simulationsService.getSimulation(id);
  }

  @Delete(':id')
  @ApiOperation({ summary: 'Excluir uma simulação' })
  @ApiResponse({ status: 200, description: 'Simulação excluída' })
  async delete(@Param('id') id: string) {
    return this.simulationsService.deleteSimulation(id);
  }
}
