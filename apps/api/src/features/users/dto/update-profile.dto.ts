import { Transform } from 'class-transformer';
import { IsEmail, IsNotEmpty, IsOptional, IsString, Matches, MaxLength } from 'class-validator';

const trim = ({ value }: { value: unknown }) => (typeof value === 'string' ? value.trim() : value);
/** Empty optional fields are stored as null. */
const trimOrNull = ({ value }: { value: unknown }) =>
  typeof value === 'string' ? value.trim() || null : value;

export class UpdateProfileDto {
  @Transform(trim)
  @IsString()
  @IsNotEmpty({ message: 'Enter your first name.' })
  @MaxLength(64)
  firstName: string;

  @Transform(trim)
  @IsString()
  @IsNotEmpty({ message: 'Enter your last name.' })
  @MaxLength(64)
  lastName: string;

  @Transform(({ value }) => (typeof value === 'string' ? value.trim().toLowerCase() : value))
  @IsEmail({}, { message: 'Enter a valid email address.' })
  @MaxLength(254)
  email: string;

  @Transform(trimOrNull)
  @IsOptional()
  @IsString()
  @MaxLength(64)
  jobTitle?: string | null;

  @Transform(trimOrNull)
  @IsOptional()
  @IsString()
  @Matches(/^\+?[0-9 ()-]{7,20}$/, { message: 'Enter a valid phone number.' })
  phone?: string | null;
}
