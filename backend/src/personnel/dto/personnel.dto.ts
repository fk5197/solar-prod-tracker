import { IsBoolean, IsOptional, IsString } from 'class-validator';

export class CreateCrewDto {
  @IsString() name!: string;
  @IsOptional() @IsString() supervisorId?: string;
}

export class UpdateCrewDto {
  @IsOptional() @IsString() name?: string;
  @IsOptional() @IsString() supervisorId?: string;
  @IsOptional() @IsBoolean() isActive?: boolean;
}

export class CreatePersonnelDto {
  @IsString() firstName!: string;
  @IsString() lastName!: string;
  @IsOptional() @IsString() crewId?: string;
  @IsOptional() @IsString() userId?: string;
  @IsOptional() @IsString() externalId?: string;
  @IsOptional() @IsString() trade?: string;
}

export class UpdatePersonnelDto {
  @IsOptional() @IsString() firstName?: string;
  @IsOptional() @IsString() lastName?: string;
  @IsOptional() @IsString() crewId?: string;
  @IsOptional() @IsString() userId?: string;
  @IsOptional() @IsString() externalId?: string;
  @IsOptional() @IsString() trade?: string;
  @IsOptional() @IsBoolean() isActive?: boolean;
}
