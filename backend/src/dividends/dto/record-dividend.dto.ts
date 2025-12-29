import { IsNumber, IsString, IsBoolean, IsOptional, IsDateString, Min } from 'class-validator';
import { ApiProperty } from '@nestjs/swagger';

export class RecordDividendDto {
  @ApiProperty({ example: 150.00 })
  @IsNumber()
  @Min(0)
  amount: number;

  @ApiProperty({ example: 0 })
  @IsNumber()
  @Min(0)
  monthIndex: number;

  @ApiProperty({ example: 'Stocks' })
  @IsString()
  source: string;

  @ApiProperty({ required: false })
  @IsDateString()
  @IsOptional()
  paymentDate?: Date;

  @ApiProperty({ required: false, default: true })
  @IsBoolean()
  @IsOptional()
  reinvested?: boolean;
}
