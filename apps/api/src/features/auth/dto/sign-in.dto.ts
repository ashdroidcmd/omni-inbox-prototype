import { IsNotEmpty, IsString, MaxLength } from 'class-validator';

export class SignInDto {
  /** The business to sign in to, such as "torquebay". */
  @IsString()
  @IsNotEmpty()
  @MaxLength(64)
  workspace: string;

  @IsString()
  @IsNotEmpty()
  @MaxLength(64)
  username: string;

  @IsString()
  @IsNotEmpty()
  @MaxLength(128)
  password: string;
}
