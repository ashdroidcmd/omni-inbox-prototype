import { Link } from 'react-router';
import { ChannelIcon } from '@/components/ChannelIcon';
import { CHANNELS } from '@/config/channels';
import type { Overview } from '../types';

export function ChannelBreakdown({ channels }: Pick<Overview, 'channels'>) {
  const highest = Math.max(1, ...channels.map(({ open }) => open));

  return (
    <ul className="space-y-3">
      {[...channels]
        .sort((a, b) => b.open - a.open)
        .map(({ channel, open }) => (
          <li key={channel}>
            <Link
              to={`/inbox?channel=${channel}`}
              className="group flex items-center gap-3 rounded-md text-sm outline-none focus-visible:ring-[3px] focus-visible:ring-ring/50"
            >
              <ChannelIcon channel={channel} className="size-7 [&_svg]:size-4" />
              <span className="w-36 group-hover:underline">{CHANNELS[channel].label}</span>
              <span className="h-2 flex-1 rounded-full bg-muted">
                <span
                  className="block h-full rounded-full bg-primary"
                  style={{ width: `${(open / highest) * 100}%` }}
                />
              </span>
              <span className="w-6 text-right font-medium tabular-nums">{open}</span>
            </Link>
          </li>
        ))}
    </ul>
  );
}
