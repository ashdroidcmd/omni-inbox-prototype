import { IsBoolean } from 'class-validator';

export class SetAwayDto {
  @IsBoolean()
  isAway: boolean;
}
