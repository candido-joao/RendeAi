import { Controller, Get, Post, Patch, Delete, Query, Param, UseGuards, Request, Body } from '@nestjs/common';
import { ApiTags, ApiOperation, ApiBearerAuth, ApiResponse, ApiQuery } from '@nestjs/swagger';
import { ContributionsService } from './contributions.service';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { RecordContributionDto } from './dto/record-contribution.dto';
import { CreateContributionDto } from './dto/create-contribution.dto';
import { UpdateContributionDto } from './dto/update-contribution.dto';

@ApiTags('contributions')
@ApiBearerAuth('JWT-auth')
@UseGuards(JwtAuthGuard)
@Controller('contributions')
export class ContributionsController {
  constructor(private contributionsService: ContributionsService) {}

  @Get('history')
  @ApiOperation({ summary: 'Get contribution history' })
  @ApiQuery({ name: 'limit', required: false, type: Number })
  @ApiResponse({ status: 200, description: 'Contribution history retrieved' })
  async getHistory(@Request() req: any, @Query('limit') limit?: string) {
    const limitNum = limit ? parseInt(limit, 10) : undefined;
    return this.contributionsService.getHistory(req.user.userId, limitNum);
  }

  @Get('projections')
  @ApiOperation({ summary: 'Project future contributions' })
  @ApiQuery({ name: 'months', required: true, type: Number })
  @ApiResponse({ status: 200, description: 'Projections calculated' })
  async getProjections(@Request() req: any, @Query('months') months: string) {
    const monthsNum = parseInt(months, 10);
    return this.contributionsService.projectContributions(req.user.userId, monthsNum);
  }

  @Get('statistics')
  @ApiOperation({ summary: 'Get contribution statistics' })
  @ApiResponse({ status: 200, description: 'Statistics retrieved' })
  async getStatistics(@Request() req: any) {
    return this.contributionsService.getStatistics(req.user.userId);
  }

  @Post('record')
  @ApiOperation({ summary: 'Record a monthly contribution' })
  @ApiResponse({ status: 201, description: 'Contribution recorded' })
  async recordContribution(@Request() req: any, @Body() dto: RecordContributionDto) {
    return this.contributionsService.recordContribution(req.user.userId, dto.monthIndex);
  }

  @Post()
  @ApiOperation({ summary: 'Create a new contribution with custom allocation' })
  @ApiResponse({ status: 201, description: 'Contribution created' })
  async create(@Request() req: any, @Body() dto: CreateContributionDto) {
    return this.contributionsService.createContribution(req.user.userId, dto);
  }

  @Patch(':id')
  @ApiOperation({ summary: 'Update a contribution' })
  @ApiResponse({ status: 200, description: 'Contribution updated' })
  async update(@Request() req: any, @Param('id') id: string, @Body() dto: UpdateContributionDto) {
    return this.contributionsService.updateContribution(req.user.userId, id, dto);
  }

  @Delete(':id')
  @ApiOperation({ summary: 'Delete a contribution' })
  @ApiResponse({ status: 200, description: 'Contribution deleted' })
  async delete(@Request() req: any, @Param('id') id: string) {
    return this.contributionsService.deleteContribution(req.user.userId, id);
  }

  @Post('recalculate-portfolio')
  @ApiOperation({ summary: 'Recalculate portfolio based on all contributions' })
  @ApiResponse({ status: 200, description: 'Portfolio recalculated' })
  async recalculatePortfolio(@Request() req: any) {
    return this.contributionsService.recalculatePortfolio(req.user.userId);
  }
}
