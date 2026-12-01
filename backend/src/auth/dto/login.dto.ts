import { Transform } from 'class-transformer';
import { IsEmail, IsNotEmpty, IsString, MaxLength } from 'class-validator';
import { trimLowerString } from '../../common/utils/dto-transforms.util';

export class LoginDto {
  @Transform(trimLowerString)
  @IsEmail({}, { message: 'El campo username debe ser un correo válido.' })
  @IsNotEmpty({ message: 'El campo username es obligatorio.' })
  @MaxLength(150, { message: 'El campo username es demasiado largo.' })
  username!: string;

  @IsString({ message: 'El campo password debe ser texto.' })
  @IsNotEmpty({ message: 'El campo password es obligatorio.' })
  @MaxLength(128, { message: 'El campo password es demasiado largo.' })
  password!: string;
}
