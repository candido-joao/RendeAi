import { Module } from '@nestjs/common';
import { DividendsService } from './dividends.service';
import { DividendsController } from './dividends.controller';

@Module({
  providers: [DividendsService],
  controllers: [DividendsController],
  exports: [DividendsService],
})
export class DividendsModule {}
