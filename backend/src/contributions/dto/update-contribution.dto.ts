import { IsNumber, Min, IsOptional, IsDateString } from 'class-validator';
import { ApiProperty } from '@nestjs/swagger';

export class UpdateContributionDto {
  @ApiProperty({ example: 300.0, description: 'Total contribution amount', required: false })
  @IsNumber()
  @Min(0)
  @IsOptional()
  amount?: number;

  @ApiProperty({
    example: '2025-01-15',
    description: 'Date when the contribution was made',
    required: false,
  })
  @IsDateString()
  @IsOptional()
  contributionDate?: string;

  @ApiProperty({ example: 60.0, description: 'Amount allocated to stocks', required: false })
  @IsNumber()
  @Min(0)
  @IsOptional()
  stocksAmount?: number;

  @ApiProperty({ example: 90.0, description: 'Amount allocated to funds', required: false })
  @IsNumber()
  @Min(0)
  @IsOptional()
  fundsAmount?: number;

  @ApiProperty({ example: 150.0, description: 'Amount allocated to fixed income', required: false })
  @IsNumber()
  @Min(0)
  @IsOptional()
  fixedIncomeAmount?: number;

  @ApiProperty({ example: 0, description: 'Month index (0-11)', required: false })
  @IsNumber()
  @Min(0)
  @IsOptional()
  monthIndex?: number;
}
