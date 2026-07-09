import {
  IsDateString,
  IsLatitude,
  IsLongitude,
  IsNumber,
  IsOptional,
  IsString,
} from 'class-validator';

export class CreateProductionDto {
  @IsDateString() date!: string;
  @IsString() categoryId!: string;
  @IsString() attributeId!: string;
  @IsNumber() qty!: number;
  @IsString() unit!: string;
  @IsOptional() @IsString() notes?: string;
  @IsOptional() @IsString() activityId?: string;
  @IsOptional() @IsString() featureId?: string;
  @IsOptional() @IsString() crewId?: string;
  @IsOptional() @IsString() personnelId?: string;
  // Optional point. If provided AND featureId is omitted, the service will
  // try to spatially assign featureId via ST_Contains.
  @IsOptional() @IsLatitude() lat?: number;
  @IsOptional() @IsLongitude() lng?: number;
}

export class UpdateProductionDto {
  @IsOptional() @IsDateString() date?: string;
  @IsOptional() @IsNumber() qty?: number;
  @IsOptional() @IsString() unit?: string;
  @IsOptional() @IsString() notes?: string;
  @IsOptional() @IsString() activityId?: string;
  @IsOptional() @IsString() featureId?: string;
  @IsOptional() @IsString() crewId?: string;
  @IsOptional() @IsString() personnelId?: string;
}

export class ProductionQuery {
  @IsOptional() @IsDateString() from?: string;
  @IsOptional() @IsDateString() to?: string;
  @IsOptional() @IsString() categoryId?: string;
  @IsOptional() @IsString() attributeId?: string;
  @IsOptional() @IsString() crewId?: string;
  @IsOptional() @IsString() activityId?: string;
}
