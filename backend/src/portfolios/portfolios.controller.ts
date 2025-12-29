import { Controller, Get, Post, Query, UseGuards, Request, Body } from '@nestjs/common';
import { ApiTags, ApiOperation, ApiBearerAuth, ApiResponse, ApiQuery } from '@nestjs/swagger';
import { PortfoliosService } from './portfolios.service';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { CreateSnapshotDto } from './dto/create-snapshot.dto';

@ApiTags('portfolios')
@ApiBearerAuth('JWT-auth')
@UseGuards(JwtAuthGuard)
@Controller('portfolios')
export class PortfoliosController {
  constructor(private portfoliosService: PortfoliosService) {}

  @Get()
  @ApiOperation({ summary: 'Get user portfolio' })
  @ApiResponse({ status: 200, description: 'Portfolio retrieved' })
  async getPortfolio(@Request() req: any) {
    return this.portfoliosService.getPortfolio(req.user.userId);
  }

  @Get('summary')
  @ApiOperation({ summary: 'Get portfolio summary' })
  @ApiResponse({ status: 200, description: 'Summary retrieved' })
  async getSummary(@Request() req: any) {
    return this.portfoliosService.getPortfolioSummary(req.user.userId);
  }

  @Post('snapshot')
  @ApiOperation({ summary: 'Create portfolio snapshot' })
  @ApiResponse({ status: 201, description: 'Snapshot created' })
  async createSnapshot(@Request() req: any, @Body() dto: CreateSnapshotDto) {
    return this.portfoliosService.createSnapshot(req.user.userId, dto.monthIndex);
  }

  @Get('growth')
  @ApiOperation({ summary: 'Get growth history' })
  @ApiQuery({ name: 'months', required: false, type: Number })
  @ApiResponse({ status: 200, description: 'Growth history retrieved' })
  async getGrowth(@Request() req: any, @Query('months') months?: string) {
    const monthsNum = months ? parseInt(months, 10) : 12;
    return this.portfoliosService.getGrowthHistory(req.user.userId, monthsNum);
  }

  @Get('metrics')
  @ApiOperation({ summary: 'Get performance metrics' })
  @ApiResponse({ status: 200, description: 'Metrics retrieved' })
  async getMetrics(@Request() req: any) {
    return this.portfoliosService.getPerformanceMetrics(req.user.userId);
  }
}
