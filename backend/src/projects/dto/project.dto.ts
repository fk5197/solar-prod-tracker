import { IsBoolean, IsDateString, IsInt, IsNumber, IsOptional, IsString, Min } from 'class-validator';

export class CreateProjectDto {
  @IsString() code!: string;
  @IsString() name!: string;
  @IsOptional() @IsString() description?: string;
  @IsOptional() @IsString() timezone?: string;
  @IsOptional() @IsDateString() startDate?: string;
  @IsOptional() @IsDateString() endDate?: string;
}

export class UpdateProjectDto {
  @IsOptional() @IsString() name?: string;
  @IsOptional() @IsString() description?: string;
  @IsOptional() @IsString() timezone?: string;
  @IsOptional() @IsDateString() startDate?: string;
  @IsOptional() @IsDateString() endDate?: string;
  @IsOptional() @IsBoolean() isArchived?: boolean;
}

export class UpsertMembershipDto {
  @IsString() userId!: string;
  @IsString() roleCode!: string; // matches Role.code
}

export class CreateCategoryDto {
  @IsString() code!: string;
  @IsString() name!: string;
  @IsOptional() @IsInt() @Min(0) sortOrder?: number;
}

export class CreateAttributeDto {
  @IsString() code!: string;
  @IsString() name!: string;
  @IsString() defaultUnit!: string;
  @IsOptional() @IsNumber() budgetedQty?: number;
  @IsOptional() @IsInt() @Min(0) sortOrder?: number;
}
