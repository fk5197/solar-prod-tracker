import { ArrayUnique, IsIn, IsString } from 'class-validator';

export class LinkFeaturesDto {
  @IsString({ each: true })
  @ArrayUnique()
  featureIds!: string[];
}

export class ImportMetaDto {
  @IsIn(['P6', 'MSP', 'Other'])
  source!: 'P6' | 'MSP' | 'Other';
}
