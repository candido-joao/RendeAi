import {
  IsString,
  IsNumber,
  IsOptional,
  IsDateString,
  IsArray,
  ValidateNested,
  Min,
} from 'class-validator';
import { Type } from 'class-transformer';
import { ApiProperty } from '@nestjs/swagger';

class MilestoneDto {
  @ApiProperty({ example: 'First R$10k' })
  @IsString()
  title: string;

  @ApiProperty({ example: 10000.0 })
  @IsNumber()
  @Min(0)
  targetAmount: number;
}

export class CreateGoalDto {
  @ApiProperty({ example: 'Financial Independence' })
  @IsString()
  title: string;

  @ApiProperty({ example: 1000000.0 })
  @IsNumber()
  @Min(0)
  targetAmount: number;

  @ApiProperty({ required: false, example: 5000.0 })
  @IsNumber()
  @Min(0)
  @IsOptional()
  targetMonthlyDividend?: number;

  @ApiProperty({ required: false })
  @IsDateString()
  @IsOptional()
  targetDate?: Date;

  @ApiProperty({ required: false, type: [MilestoneDto] })
  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => MilestoneDto)
  @IsOptional()
  milestones?: MilestoneDto[];
}
