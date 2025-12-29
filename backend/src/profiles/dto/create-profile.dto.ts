import { IsEnum, IsNumber, IsOptional, Min } from 'class-validator';
import { ApiProperty } from '@nestjs/swagger';
import { RiskProfileType, ContributionEscalationType } from '@prisma/client';

export class CreateProfileDto {
  @ApiProperty({ enum: RiskProfileType, example: RiskProfileType.MODERATE })
  @IsEnum(RiskProfileType)
  riskProfileType: RiskProfileType;

  @ApiProperty({ example: 5000.00 })
  @IsNumber()
  @Min(0)
  monthlyIncome: number;

  @ApiProperty({ required: false, example: 10000.00 })
  @IsNumber()
  @Min(0)
  @IsOptional()
  currentSavings?: number;

  @ApiProperty({ required: false, example: 750.00 })
  @IsNumber()
  @Min(0)
  @IsOptional()
  monthlyContribution?: number;

  @ApiProperty({ enum: ContributionEscalationType, required: false })
  @IsEnum(ContributionEscalationType)
  @IsOptional()
  escalationType?: ContributionEscalationType;

  @ApiProperty({ required: false, example: 100.00 })
  @IsNumber()
  @Min(0)
  @IsOptional()
  escalationAmount?: number;

  @ApiProperty({ required: false, example: 12 })
  @IsNumber()
  @Min(1)
  @IsOptional()
  escalationFrequency?: number;
}
