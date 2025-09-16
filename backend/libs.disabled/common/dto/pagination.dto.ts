import { IsInt, IsOptional, IsIn, Max, Min, IsBoolean, IsString } from 'class-validator';
import { Type } from 'class-transformer';

export class OffsetPageRequestDto {
  @Type(() => Number) @IsInt() @Min(1) @IsOptional() page = 1;
  @Type(() => Number) @IsInt() @Min(1) @Max(100) @IsOptional() pageSize = 20;
  @IsString() @IsOptional() query?: string;
  @IsString() @IsOptional() sortBy?: string;
  @IsIn(['asc', 'desc']) @IsOptional() sortDir: 'asc' | 'desc' = 'desc';
  @Type(() => Boolean) @IsBoolean() @IsOptional() includeTotal = false;
}
