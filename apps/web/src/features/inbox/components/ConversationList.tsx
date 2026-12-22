import { Search } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { Button } from '@/components/ui/button';
import { ChannelIcon } from '@/components/ChannelIcon';
import { StatusMessage } from '@/components/StatusMessage';
import { Input } from '@/components/ui/input';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { CHANNEL_KEYS, CHANNELS } from '@/config/channels';
import { useCurrentUser } from '@/features/auth/hooks/useAccount';
import { cn } from '@/lib/utils';
import { useBranches, useInboxPages } from '../hooks/useConversations';
import { useInboxFilters } from '../hooks/useInboxFilters';
import { UNSORTED, VIEWS, type View } from '../utils/filters';
import { ConversationListItem } from './ConversationListItem';

const ALL = 'all';

export function ConversationList({ selectedId }: { selectedId?: string }) {
  const user = useCurrentUser();
  const { view, channel, branch, queryString, setFilter } = useInboxFilters();
  const [search, setSearch] = useState('');
  const debouncedSearch = useDebounced(search, 300);
  const { data, error, fetchNextPage, hasNextPage, isFetchingNextPage } = useInboxPages({
    view,
    channel,
    branch,
    search: debouncedSearch,
  });

  const firstPage = data?.pages[0];
  // A conversation can move between pages when it changes, so show each one once.
  const visible = [
    ...new Map(data?.pages.flatMap((page) => page.items).map((c) => [c.id, c])).values(),
  ];
  const total = firstPage?.counts[view] ?? 0;
  const isFiltered = Boolean(channel || branch || search);

  // Load the next page when the end of the list scrolls into view.
  const endRef = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const end = endRef.current;
    if (!end || !hasNextPage) return;
    const observer = new IntersectionObserver(([entry]) => {
      if (entry.isIntersecting && !isFetchingNextPage) void fetchNextPage();
    });
    observer.observe(end);
    return () => observer.disconnect();
  }, [hasNextPage, isFetchingNextPage, fetchNextPage]);

  return (
    <div className="flex h-full flex-col">
      <div className="space-y-3 border-b p-3">
        <div className="relative">
          <Search className="absolute top-2.5 left-3 size-4 text-muted-foreground" />
          <Input
            type="search"
            aria-label="Search enquiries"
            placeholder="Search customer or message"
            className="pl-9"
            value={search}
            onChange={({ target }) => setSearch(target.value)}
          />
        </div>

        <div className="flex flex-wrap items-center gap-1.5" role="group" aria-label="Filter by channel">
          {CHANNEL_KEYS.map((key) => (
            <button
              key={key}
              type="button"
              aria-pressed={channel === key}
              aria-label={CHANNELS[key].label}
              onClick={() => setFilter('channel', channel === key ? null : key)}
              className={cn(
                'cursor-pointer rounded-lg border-2 border-transparent p-0.5 outline-none focus-visible:ring-[3px] focus-visible:ring-ring/50',
                channel === key && 'border-primary',
                channel && channel !== key && 'opacity-40',
              )}
            >
              <ChannelIcon channel={key} className="size-7 [&_svg]:size-4" />
            </button>
          ))}
          {user.isOwner && <BranchFilter value={branch} onChange={(v) => setFilter('branch', v)} />}
        </div>

        <div className="flex flex-wrap gap-1" role="group" aria-label="Filter by status">
          {(Object.keys(VIEWS) as View[])
            .filter((key) => key !== 'mine' || !user.isOwner)
            .map((key) => (
              <button
                key={key}
                type="button"
                aria-pressed={view === key}
                onClick={() => setFilter('view', key)}
                className={cn(
                  'cursor-pointer rounded-md px-2 py-1 text-xs font-medium text-muted-foreground outline-none hover:bg-accent focus-visible:ring-[3px] focus-visible:ring-ring/50',
                  view === key && 'bg-primary text-primary-foreground hover:bg-primary',
                )}
              >
                {VIEWS[key].label}{' '}
                <span className="tabular-nums">
                  {firstPage?.counts[key] ?? '–'}
                </span>
              </button>
            ))}
        </div>
      </div>

      <div className="min-h-0 flex-1 overflow-y-auto">
        {!data && (
          <StatusMessage
            title={error ? "Enquiries couldn't be loaded" : 'Loading enquiries…'}
            description={error?.message}
          />
        )}
        {data && visible.length === 0 && (
          <StatusMessage
            title="Nothing here"
            description={isFiltered ? 'No enquiries match these filters.' : VIEWS[view].empty}
          />
        )}
        {visible.map((conversation) => (
          <ConversationListItem
            key={conversation.id}
            conversation={conversation}
            isSelected={conversation.id === selectedId}
            queryString={queryString}
          />
        ))}
        {visible.length > 0 && (
          <div ref={endRef} className="flex flex-col items-center gap-2 p-4 text-xs text-muted-foreground">
            <p>
              Showing {visible.length} of {total}
            </p>
            {hasNextPage && (
              <Button
                variant="outline"
                size="sm"
                onClick={() => void fetchNextPage()}
                disabled={isFetchingNextPage}
              >
                {isFetchingNextPage ? 'Loading…' : 'Load more'}
              </Button>
            )}
          </div>
        )}
      </div>
    </div>
  );
}

interface BranchFilterProps {
  value: string | null;
  onChange: (branch: string | null) => void;
}

function BranchFilter({ value, onChange }: BranchFilterProps) {
  const { data: branches = [] } = useBranches();
  return (
    <Select value={value ?? ALL} onValueChange={(next) => onChange(next === ALL ? null : next)}>
      <SelectTrigger aria-label="Filter by branch" className="ml-auto h-8 w-36">
        <SelectValue />
      </SelectTrigger>
      <SelectContent>
        <SelectItem value={ALL}>All branches</SelectItem>
        {branches.map(({ id, name }) => (
          <SelectItem key={id} value={id}>
            {name}
          </SelectItem>
        ))}
        <SelectItem value={UNSORTED}>Unsorted</SelectItem>
      </SelectContent>
    </Select>
  );
}

/** The value, once it has stopped changing for `delay` ms. Saves a request per keystroke. */
function useDebounced<T>(value: T, delay: number) {
  const [debounced, setDebounced] = useState(value);
  useEffect(() => {
    const timer = setTimeout(() => setDebounced(value), delay);
    return () => clearTimeout(timer);
  }, [value, delay]);
  return debounced;
}
