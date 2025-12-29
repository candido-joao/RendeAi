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
  @ApiOperation({ summary: 'Create a market crash simulation' })
  @ApiResponse({ status: 201, description: 'Simulation created' })
  async create(@Request() req: any, @Body() dto: CreateSimulationDto) {
    return this.simulationsService.createSimulation(req.user.userId, dto);
  }

  @Get()
  @ApiOperation({ summary: 'Get all simulations' })
  @ApiResponse({ status: 200, description: 'Simulations retrieved' })
  async getAll(@Request() req: any) {
    return this.simulationsService.getSimulations(req.user.userId);
  }

  @Get('compare')
  @ApiOperation({ summary: 'Compare multiple crash scenarios' })
  @ApiResponse({ status: 200, description: 'Scenarios compared' })
  async compare(@Request() req: any) {
    return this.simulationsService.compareScenarios(req.user.userId);
  }

  @Get(':id')
  @ApiOperation({ summary: 'Get a specific simulation' })
  @ApiResponse({ status: 200, description: 'Simulation retrieved' })
  async getOne(@Param('id') id: string) {
    return this.simulationsService.getSimulation(id);
  }

  @Delete(':id')
  @ApiOperation({ summary: 'Delete a simulation' })
  @ApiResponse({ status: 200, description: 'Simulation deleted' })
  async delete(@Param('id') id: string) {
    return this.simulationsService.deleteSimulation(id);
  }
}
