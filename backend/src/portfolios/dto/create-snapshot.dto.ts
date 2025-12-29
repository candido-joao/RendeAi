import { IsNumber, Min } from 'class-validator';
import { ApiProperty } from '@nestjs/swagger';

export class CreateSnapshotDto {
  @ApiProperty({ example: 0 })
  @IsNumber()
  @Min(0)
  monthIndex: number;
}
