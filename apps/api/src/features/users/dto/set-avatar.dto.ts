import { IsString, Matches, MaxLength } from 'class-validator';

export class SetAvatarDto {
  /** A data URL. The browser resizes photos to 256 px before sending them. */
  @IsString()
  @MaxLength(130_000, { message: 'That photo is too large. Choose a smaller one.' })
  @Matches(/^data:image\/(png|jpeg|webp);base64,[A-Za-z0-9+/]+=*$/, {
    message: 'Choose a PNG, JPEG or WebP image.',
  })
  image: string;
}
