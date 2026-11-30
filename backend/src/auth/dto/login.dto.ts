import { Transform } from 'class-transformer';
import { IsEmail, IsNotEmpty, IsString } from 'class-validator';

export class LoginDto {
  @Transform(({ value }: { value: unknown }) =>
    typeof value === 'string' ? value.trim().toLowerCase() : value,
  )
  @IsEmail({}, { message: 'El campo username debe ser un correo válido.' })
  @IsNotEmpty({ message: 'El campo username es obligatorio.' })
  username!: string;

  @IsString({ message: 'El campo password debe ser texto.' })
  @IsNotEmpty({ message: 'El campo password es obligatorio.' })
  password!: string;
}
