import { Channel } from '@prisma/client';
import { Transform, Type } from 'class-transformer';
import { IsEnum, IsIn, IsInt, IsOptional, IsString, Max, MaxLength, Min } from 'class-validator';

export const INBOX_VIEWS = ['open', 'mine', 'unclaimed', 'overdue', 'cover', 'resolved'] as const;
export type InboxView = (typeof INBOX_VIEWS)[number];

/** One page of the inbox. Every filter is applied on the server. */
export class InboxQueryDto {
  @IsOptional()
  @IsIn(INBOX_VIEWS)
  view: InboxView = 'open';

  @IsOptional()
  @IsEnum(Channel)
  channel?: Channel;

  /** A branch id, or "unsorted" for enquiries without one. */
  @IsOptional()
  @IsString()
  @MaxLength(64)
  branch?: string;

  @IsOptional()
  @Transform(({ value }) => (typeof value === 'string' ? value.trim() : value))
  @IsString()
  @MaxLength(100)
  search?: string;

  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(0)
  offset = 0;

  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(100)
  limit = 25;
}
