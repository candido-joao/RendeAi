import { IsString, IsNumber, Min, Max } from 'class-validator';
import { ApiProperty } from '@nestjs/swagger';

export class CreateSimulationDto {
  @ApiProperty({ example: 'Market Crash 2025' })
  @IsString()
  name: string;

  @ApiProperty({ example: 30, description: 'Crash percentage (0-100)' })
  @IsNumber()
  @Min(0)
  @Max(100)
  crashPercentage: number;

  @ApiProperty({ example: 24, description: 'Month when crash occurs' })
  @IsNumber()
  @Min(0)
  startMonth: number;

  @ApiProperty({ example: 18, description: 'Months to recover from crash' })
  @IsNumber()
  @Min(1)
  recoveryMonths: number;

  @ApiProperty({ example: 120, description: 'Total months to simulate' })
  @IsNumber()
  @Min(1)
  @Max(600)
  simulationMonths: number;
}
