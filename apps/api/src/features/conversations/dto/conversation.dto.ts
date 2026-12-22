import { Transform } from 'class-transformer';
import { IsNotEmpty, IsString, MaxLength } from 'class-validator';

const trim = ({ value }: { value: unknown }) => (typeof value === 'string' ? value.trim() : value);

/** Used for customer replies and internal notes. */
export class TextDto {
  @Transform(trim)
  @IsString()
  @IsNotEmpty()
  @MaxLength(2000)
  body: string;
}

export class AssignDto {
  @IsString()
  @IsNotEmpty()
  userId: string;
}

export class MoveDto {
  @IsString()
  @IsNotEmpty()
  branchId: string;
}
