import {
  Controller,
  Get,
  Post,
  Patch,
  Delete,
  Query,
  UseGuards,
  Request,
  Body,
  Param,
} from '@nestjs/common';
import { ApiTags, ApiOperation, ApiBearerAuth, ApiResponse } from '@nestjs/swagger';
import { DividendsService } from './dividends.service';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { PaginationDto } from '../common/dto/pagination.dto';
import { RecordDividendDto } from './dto/record-dividend.dto';
import { BulkUpdateReinvestedDto } from './dto/bulk-update-reinvested.dto';

@ApiTags('dividends')
@ApiBearerAuth('JWT-auth')
@UseGuards(JwtAuthGuard)
@Controller('dividends')
export class DividendsController {
  constructor(private dividendsService: DividendsService) {}

  @Post('record')
  @ApiOperation({ summary: 'Record a dividend payment' })
  @ApiResponse({ status: 201, description: 'Dividend recorded' })
  async recordDividend(@Request() req: any, @Body() dto: RecordDividendDto) {
    return this.dividendsService.recordDividend(req.user.userId, dto);
  }

  @Get('history')
  @ApiOperation({ summary: 'Get dividend history with pagination' })
  @ApiResponse({ status: 200, description: 'Paginated dividend history retrieved' })
  async getHistory(@Request() req: any, @Query() pagination: PaginationDto) {
    return this.dividendsService.getDividendHistory(req.user.userId, pagination);
  }

  @Get('statistics')
  @ApiOperation({ summary: 'Get dividend statistics' })
  @ApiResponse({ status: 200, description: 'Statistics retrieved' })
  async getStatistics(@Request() req: any) {
    return this.dividendsService.getDividendStatistics(req.user.userId);
  }

  @Get('projection')
  @ApiOperation({ summary: 'Get monthly dividend projection' })
  @ApiResponse({ status: 200, description: 'Projection calculated' })
  async getProjection(@Request() req: any) {
    return this.dividendsService.getMonthlyDividendProjection(req.user.userId);
  }

  @Patch('bulk-reinvest')
  @ApiOperation({ summary: 'Bulk update reinvested status' })
  @ApiResponse({ status: 200, description: 'Dividends updated' })
<<<<<<< HEAD
  async bulkUpdateReinvested(@Request() req: any, @Body() body: BulkUpdateReinvestedDto) {
=======
  async bulkUpdateReinvested(
    @Request() req: any,
    @Body() body: BulkUpdateReinvestedDto,
  ) {
>>>>>>> origin/main
    return this.dividendsService.bulkUpdateReinvested(req.user.userId, body.ids, body.reinvested);
  }

  @Patch(':id')
  @ApiOperation({ summary: 'Update a dividend' })
  @ApiResponse({ status: 200, description: 'Dividend updated' })
  async updateDividend(
    @Request() req: any,
    @Param('id') id: string,
    @Body() dto: RecordDividendDto,
  ) {
    return this.dividendsService.updateDividend(req.user.userId, id, dto);
  }

  @Delete(':id')
  @ApiOperation({ summary: 'Delete a dividend' })
  @ApiResponse({ status: 200, description: 'Dividend deleted' })
  async deleteDividend(@Request() req: any, @Param('id') id: string) {
    return this.dividendsService.deleteDividend(req.user.userId, id);
  }
}
