import { Currency } from '@prisma/client';
import { Type } from 'class-transformer';
import {
  IsEnum,
  IsNumber,
  IsOptional,
  IsString,
  MaxLength,
  Min,
  MinLength,
  ValidateNested,
} from 'class-validator';
import { EventDetailDto, TripDetailDto } from './create-plan.dto';

export class UpdatePlanDto {
  @IsOptional()
  @IsString()
  @MinLength(2)
  @MaxLength(120)
  title?: string;

  @IsOptional()
  @IsEnum(Currency)
  currency?: Currency;

  @IsOptional()
  @IsNumber()
  @Min(0)
  estimatedBudget?: number;

  @IsOptional()
  @ValidateNested()
  @Type(() => TripDetailDto)
  tripDetail?: TripDetailDto;

  @IsOptional()
  @ValidateNested()
  @Type(() => EventDetailDto)
  eventDetail?: EventDetailDto;
}