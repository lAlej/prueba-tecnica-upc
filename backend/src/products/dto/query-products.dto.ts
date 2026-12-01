import { Transform, Type } from 'class-transformer';
import { IsInt, IsOptional, IsString, Max, MaxLength, Min } from 'class-validator';
import {
  trimString,
  trimUpperString,
} from '../../common/utils/dto-transforms.util';

export class QueryProductsDto {
  @IsOptional()
  @Type(() => Number)
  @IsInt({ message: 'page debe ser un número entero.' })
  @Min(1, { message: 'page debe ser mayor o igual a 1.' })
  @Max(10000, { message: 'page supera el máximo permitido.' })
  page: number = 1;

  @IsOptional()
  @Type(() => Number)
  @IsInt({ message: 'limit debe ser un número entero.' })
  @Min(1, { message: 'limit debe ser mayor o igual a 1.' })
  @Max(100, { message: 'limit no puede superar 100 registros por página.' })
  limit: number = 20;

  @IsOptional()
  @Transform(trimString)
  @IsString()
  @MaxLength(100, { message: 'search no puede superar los 100 caracteres.' })
  search?: string;

  @IsOptional()
  @Transform(trimUpperString)
  @IsString()
  @MaxLength(50)
  categoryCode?: string;

  @IsOptional()
  @Transform(trimUpperString)
  @IsString()
  @MaxLength(50)
  subCategoryCode?: string;
}
