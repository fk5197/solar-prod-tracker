import { Type } from 'class-transformer';
import {
  ArrayMinSize,
  IsArray,
  IsDateString,
  IsIn,
  IsNumber,
  IsOptional,
  IsString,
  Min,
  ValidateNested,
} from 'class-validator';

export class TimesheetLineDto {
  @IsNumber() @Min(0) regularHrs!: number;
  @IsOptional() @IsNumber() @Min(0) overtimeHrs?: number;
  @IsOptional() @IsNumber() @Min(0) doubleHrs?: number;
  @IsOptional() @IsString() notes?: string;
  @IsOptional() @IsString() activityId?: string;
  @IsOptional() @IsString() categoryId?: string;
  @IsOptional() @IsString() featureId?: string;
}

export class TimesheetEntryDto {
  @IsString() personnelId!: string;
  @IsArray() @ValidateNested({ each: true }) @Type(() => TimesheetLineDto)
  lines!: TimesheetLineDto[];
}

export class CreateTimesheetDto {
  @IsDateString() date!: string;
  @IsOptional() @IsString() notes?: string;
  @IsArray() @ArrayMinSize(1) @ValidateNested({ each: true }) @Type(() => TimesheetEntryDto)
  entries!: TimesheetEntryDto[];
}

// Updates replace all entries + lines (simpler than diffing).
export class UpdateTimesheetDto {
  @IsOptional() @IsDateString() date?: string;
  @IsOptional() @IsString() notes?: string;
  @IsOptional() @IsArray() @ValidateNested({ each: true }) @Type(() => TimesheetEntryDto)
  entries?: TimesheetEntryDto[];
}

export class RejectDto {
  @IsString() reason!: string;
}

export class TimesheetQuery {
  @IsOptional() @IsDateString() from?: string;
  @IsOptional() @IsDateString() to?: string;
  @IsOptional() @IsIn(['DRAFT', 'SUBMITTED', 'APPROVED', 'REJECTED'])
  status?: 'DRAFT' | 'SUBMITTED' | 'APPROVED' | 'REJECTED';
  @IsOptional() @IsString() submittedById?: string;
}
