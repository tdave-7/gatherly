import { Currency, PlanType } from '@prisma/client';
import { Type } from 'class-transformer';
import {
  IsDateString,
  IsEnum,
  IsInt,
  IsNumber,
  IsOptional,
  IsString,
  MaxLength,
  Min,
  MinLength,
  ValidateNested,
} from 'class-validator';

export class TripDetailDto {
  @IsString()
  @MinLength(2)
  @MaxLength(120)
  destination!: string;

  @IsOptional()
  @IsDateString()
  startDate?: string;

  @IsOptional()
  @IsDateString()
  endDate?: string;

  @IsOptional()
  @IsString()
  @MaxLength(120)
  transportPreference?: string;

  @IsOptional()
  @IsString()
  @MaxLength(120)
  accommodationPreference?: string;
}

export class EventDetailDto {
  @IsString()
  @MinLength(2)
  @MaxLength(80)
  eventType!: string;

  @IsOptional()
  @IsString()
  @MaxLength(120)
  venue?: string;

  @IsOptional()
  @IsDateString()
  eventDate?: string;

  @IsOptional()
  @IsInt()
  @Min(1)
  expectedGuestCount?: number;
}

export class CreatePlanDto {
  @IsString()
  @MinLength(2)
  @MaxLength(120)
  title!: string;

  @IsEnum(PlanType)
  type!: PlanType;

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