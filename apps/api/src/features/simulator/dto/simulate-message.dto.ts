import { Channel } from '@prisma/client';
import { Transform } from 'class-transformer';
import { IsEnum, IsNotEmpty, IsOptional, IsString, MaxLength } from 'class-validator';

const trim = ({ value }: { value: unknown }) => (typeof value === 'string' ? value.trim() : value);

export class SimulateMessageDto {
  @IsEnum(Channel)
  channel: Channel;

  @Transform(trim)
  @IsString()
  @IsNotEmpty()
  @MaxLength(80)
  customerName: string;

  @Transform(trim)
  @IsString()
  @IsNotEmpty()
  @MaxLength(120)
  customerHandle: string;

  /** Leave out to send the message to Unsorted. */
  @IsOptional()
  @IsString()
  branchId?: string;

  @Transform(trim)
  @IsString()
  @IsNotEmpty()
  @MaxLength(2000)
  body: string;
}
