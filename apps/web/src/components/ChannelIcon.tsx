import { CHANNELS, type Channel } from '@/config/channels';
import { cn } from '@/lib/utils';

export function ChannelIcon({ channel, className }: { channel: Channel; className?: string }) {
  const { icon: Icon, label, color } = CHANNELS[channel];
  return (
    <span
      role="img"
      aria-label={label}
      title={label}
      className={cn(
        'flex size-5 shrink-0 items-center justify-center rounded-md [&_svg]:size-3',
        color,
        className,
      )}
    >
      <Icon />
    </span>
  );
}
