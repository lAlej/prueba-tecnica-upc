import { Transform } from 'class-transformer';
import { IsNotEmpty, IsString, Matches, MaxLength } from 'class-validator';
import {
  trimString,
  trimUpperString,
} from '../../common/utils/dto-transforms.util';

export class CreateProductDto {
  @Transform(trimString)
  @IsString({ message: 'upcCode debe ser una cadena de texto.' })
  @IsNotEmpty({ message: 'upcCode es obligatorio.' })
  @Matches(/^\d{12}$/, {
    message: 'upcCode debe tener exactamente 12 dígitos numéricos.',
  })
  upcCode!: string;

  @Transform(trimString)
  @IsString({ message: 'upcDescription debe ser una cadena de texto.' })
  @IsNotEmpty({ message: 'upcDescription es obligatorio.' })
  @MaxLength(255, {
    message: 'upcDescription no puede superar los 255 caracteres.',
  })
  upcDescription!: string;

  @Transform(trimUpperString)
  @IsString({ message: 'categoryCode debe ser una cadena de texto.' })
  @IsNotEmpty({ message: 'categoryCode es obligatorio.' })
  @MaxLength(50, {
    message: 'categoryCode no puede superar los 50 caracteres.',
  })
  categoryCode!: string;

  @Transform(trimUpperString)
  @IsString({ message: 'subCategoryCode debe ser una cadena de texto.' })
  @IsNotEmpty({ message: 'subCategoryCode es obligatorio.' })
  @MaxLength(50, {
    message: 'subCategoryCode no puede superar los 50 caracteres.',
  })
  subCategoryCode!: string;
}
