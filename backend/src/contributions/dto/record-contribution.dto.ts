import { IsNumber, Min } from 'class-validator';
import { ApiProperty } from '@nestjs/swagger';

export class RecordContributionDto {
  @ApiProperty({ example: 0, description: 'Month index (0-based)' })
  @IsNumber()
  @Min(0)
  monthIndex: number;
}
