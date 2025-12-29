import { IsEnum, IsNumber, IsOptional, IsBoolean, Min, Max } from 'class-validator';
import { ApiProperty } from '@nestjs/swagger';
import { ContributionEscalationType, RiskProfileType } from '@prisma/client';

export class UpdateProfileDto {
  @ApiProperty({ enum: RiskProfileType, required: false })
  @IsEnum(RiskProfileType)
  @IsOptional()
  riskProfileType?: RiskProfileType;

  @ApiProperty({ required: false })
  @IsNumber()
  @Min(0)
  @IsOptional()
  monthlyIncome?: number;

  @ApiProperty({ required: false })
  @IsNumber()
  @Min(0)
  @IsOptional()
  currentSavings?: number;

  @ApiProperty({ required: false })
  @IsNumber()
  @Min(0)
  @IsOptional()
  monthlyContribution?: number;

  @ApiProperty({ enum: ContributionEscalationType, required: false })
  @IsEnum(ContributionEscalationType)
  @IsOptional()
  escalationType?: ContributionEscalationType;

  @ApiProperty({ required: false })
  @IsNumber()
  @Min(0)
  @IsOptional()
  escalationAmount?: number;

  @ApiProperty({ required: false })
  @IsNumber()
  @Min(1)
  @IsOptional()
  escalationFrequency?: number;

  @ApiProperty({ required: false })
  @IsNumber()
  @Min(0)
  @Max(100)
  @IsOptional()
  stocksPercentage?: number;

  @ApiProperty({ required: false })
  @IsNumber()
  @Min(0)
  @Max(100)
  @IsOptional()
  fundsPercentage?: number;

  @ApiProperty({ required: false })
  @IsNumber()
  @Min(0)
  @Max(100)
  @IsOptional()
  fixedIncomePercentage?: number;

  @ApiProperty({ required: false })
  @IsBoolean()
  @IsOptional()
  onboardingComplete?: boolean;
}
