import {
  Controller,
  Get,
  Post,
  Patch,
  Delete,
  Body,
  Param,
  UseGuards,
  Request,
  Query,
} from '@nestjs/common';
import { ApiTags, ApiOperation, ApiBearerAuth, ApiResponse } from '@nestjs/swagger';
import { GoalsService } from './goals.service';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { PaginationDto } from '../common/dto/pagination.dto';
import { CreateGoalDto } from './dto/create-goal.dto';
import { UpdateGoalDto } from './dto/update-goal.dto';

@ApiTags('goals')
@ApiBearerAuth('JWT-auth')
@UseGuards(JwtAuthGuard)
@Controller('goals')
export class GoalsController {
  constructor(private goalsService: GoalsService) {}

  @Post()
  @ApiOperation({ summary: 'Criar uma nova meta' })
  @ApiResponse({ status: 201, description: 'Meta criada' })
  async create(@Request() req: any, @Body() dto: CreateGoalDto) {
    return this.goalsService.create(req.user.userId, dto);
  }

  @Get()
  @ApiOperation({ summary: 'Obter todas as metas do usuário com paginação' })
  @ApiResponse({ status: 200, description: 'Metas recuperadas com paginação' })
  async findAll(@Request() req: any, @Query() pagination: PaginationDto) {
    return this.goalsService.findAll(req.user.userId, pagination);
  }

  @Get(':id')
  @ApiOperation({ summary: 'Obter uma meta específica' })
  @ApiResponse({ status: 200, description: 'Meta recuperada' })
  async findOne(@Param('id') id: string) {
    return this.goalsService.findOne(id);
  }

  @Patch(':id')
  @ApiOperation({ summary: 'Atualizar uma meta' })
  @ApiResponse({ status: 200, description: 'Meta atualizada' })
  async update(@Param('id') id: string, @Body() dto: UpdateGoalDto) {
    return this.goalsService.update(id, dto);
  }

  @Delete(':id')
  @ApiOperation({ summary: 'Excluir uma meta' })
  @ApiResponse({ status: 200, description: 'Meta excluída' })
  async delete(@Param('id') id: string) {
    return this.goalsService.delete(id);
  }

  @Post('calculate-progress')
  @ApiOperation({ summary: 'Calcular progresso de todas as metas' })
  @ApiResponse({ status: 200, description: 'Progresso calculado' })
  async calculateProgress(@Request() req: any) {
    return this.goalsService.calculateProgress(req.user.userId);
  }

  @Get(':id/projection')
  @ApiOperation({ summary: 'Obter projeção da meta' })
  @ApiResponse({ status: 200, description: 'Projeção calculada' })
  async getProjection(@Request() req: any, @Param('id') id: string) {
    return this.goalsService.getGoalProjection(req.user.userId, id);
  }
}
