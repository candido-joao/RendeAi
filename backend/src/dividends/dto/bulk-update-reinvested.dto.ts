import { IsArray, IsBoolean, ArrayMinSize, IsString } from 'class-validator';
import { ApiProperty } from '@nestjs/swagger';
import { Type } from 'class-transformer';

export class BulkUpdateReinvestedDto {
  @ApiProperty({ 
    example: ['uuid-1', 'uuid-2'], 
    description: 'Array of dividend IDs to update',
    type: [String],
    isArray: true,
  })
  @IsArray()
  @ArrayMinSize(1)
  @IsString({ each: true })
  ids: string[];

  @ApiProperty({ 
    example: true, 
    description: 'Whether the dividends should be marked as reinvested',
    type: Boolean,
  })
  @IsBoolean()
  @Type(() => Boolean)
  reinvested: boolean;
}
