import { IsNumber, Min, IsDateString, IsOptional } from 'class-validator';
import { ApiProperty } from '@nestjs/swagger';

export class CreateContributionDto {
  @ApiProperty({ example: 0, description: 'Month index starting from 0' })
  @IsNumber()
  @Min(0)
  monthIndex: number;

  @ApiProperty({ example: 300.0, description: 'Total contribution amount' })
  @IsNumber()
  @Min(0)
  amount: number;

  @ApiProperty({
    example: '2025-01-15',
    description: 'Date when the contribution was made',
    required: false,
  })
  @IsDateString()
  @IsOptional()
  contributionDate?: string;

  @ApiProperty({ example: 60.0, description: 'Amount allocated to stocks' })
  @IsNumber()
  @Min(0)
  stocksAmount: number;

  @ApiProperty({ example: 90.0, description: 'Amount allocated to funds' })
  @IsNumber()
  @Min(0)
  fundsAmount: number;

  @ApiProperty({ example: 150.0, description: 'Amount allocated to fixed income' })
  @IsNumber()
  @Min(0)
  fixedIncomeAmount: number;
}
