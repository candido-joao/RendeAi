import { Controller, Get, Post, Patch, Delete, Body, Param, UseGuards, Request } from '@nestjs/common';
import { ApiTags, ApiOperation, ApiBearerAuth, ApiResponse } from '@nestjs/swagger';
import { GoalsService } from './goals.service';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { CreateGoalDto } from './dto/create-goal.dto';
import { UpdateGoalDto } from './dto/update-goal.dto';

@ApiTags('goals')
@ApiBearerAuth('JWT-auth')
@UseGuards(JwtAuthGuard)
@Controller('goals')
export class GoalsController {
  constructor(private goalsService: GoalsService) {}

  @Post()
  @ApiOperation({ summary: 'Create a new goal' })
  @ApiResponse({ status: 201, description: 'Goal created' })
  async create(@Request() req: any, @Body() dto: CreateGoalDto) {
    return this.goalsService.create(req.user.userId, dto);
  }

  @Get()
  @ApiOperation({ summary: 'Get all user goals' })
  @ApiResponse({ status: 200, description: 'Goals retrieved' })
  async findAll(@Request() req: any) {
    return this.goalsService.findAll(req.user.userId);
  }

  @Get(':id')
  @ApiOperation({ summary: 'Get a specific goal' })
  @ApiResponse({ status: 200, description: 'Goal retrieved' })
  async findOne(@Param('id') id: string) {
    return this.goalsService.findOne(id);
  }

  @Patch(':id')
  @ApiOperation({ summary: 'Update a goal' })
  @ApiResponse({ status: 200, description: 'Goal updated' })
  async update(@Param('id') id: string, @Body() dto: UpdateGoalDto) {
    return this.goalsService.update(id, dto);
  }

  @Delete(':id')
  @ApiOperation({ summary: 'Delete a goal' })
  @ApiResponse({ status: 200, description: 'Goal deleted' })
  async delete(@Param('id') id: string) {
    return this.goalsService.delete(id);
  }

  @Post('calculate-progress')
  @ApiOperation({ summary: 'Calculate progress for all goals' })
  @ApiResponse({ status: 200, description: 'Progress calculated' })
  async calculateProgress(@Request() req: any) {
    return this.goalsService.calculateProgress(req.user.userId);
  }

  @Get(':id/projection')
  @ApiOperation({ summary: 'Get goal projection' })
  @ApiResponse({ status: 200, description: 'Projection calculated' })
  async getProjection(@Request() req: any, @Param('id') id: string) {
    return this.goalsService.getGoalProjection(req.user.userId, id);
  }
}
