import { AlarmClock, Inbox, LifeBuoy, UserRoundX, type LucideIcon } from 'lucide-react';
import { Link } from 'react-router';
import { StatusMessage } from '@/components/StatusMessage';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { useCurrentUser } from '@/features/auth/hooks/useAccount';
import type { View } from '@/features/inbox/utils/filters';
import { cn } from '@/lib/utils';
import { useOverview } from './api';
import { BranchTable } from './components/BranchTable';
import { ChannelBreakdown } from './components/ChannelBreakdown';
import { StaffTable } from './components/StaffTable';

export function OverviewPage() {
  const user = useCurrentUser();
  const { data: overview, error } = useOverview();
  if (!overview) {
    return (
      <StatusMessage
        title={error ? "The overview couldn't be loaded" : 'Loading overview…'}
        description={error?.message}
      />
    );
  }
  const { totals, branches, channels, staff } = overview;

  return (
    <div className="w-full min-w-0 space-y-6 p-4 md:p-6 lg:p-8">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight">Overview</h1>
        <p className="mt-1 text-sm text-muted-foreground">
          {user.isOwner
            ? 'Open enquiries across every branch.'
            : `Open enquiries for ${user.branch?.name ?? 'your'} branch and Unsorted.`}{' '}
          Select any number to see the conversations.
        </p>
      </div>

      <div className="grid grid-cols-[repeat(auto-fit,minmax(13rem,1fr))] gap-4">
        <TotalCard
          label="Overdue, over 1 hour"
          value={totals.overdue}
          view="overdue"
          icon={AlarmClock}
          isUrgent
        />
        <TotalCard label="Unclaimed" value={totals.unclaimed} view="unclaimed" icon={UserRoundX} />
        <TotalCard label="Needs cover" value={totals.needsCover} view="cover" icon={LifeBuoy} />
        <TotalCard label="All open" value={totals.open} view="open" icon={Inbox} />
      </div>

      <Card className="overflow-hidden">
        <CardHeader className="border-b">
          <CardTitle>{user.isOwner ? 'Branches' : 'Your branch'}</CardTitle>
          <CardDescription>Select a number to see those enquiries.</CardDescription>
        </CardHeader>
        <BranchTable branches={branches} />
      </Card>

      <div className="grid grid-cols-[repeat(auto-fit,minmax(min(100%,26rem),1fr))] gap-6">
        <Card>
          <CardHeader className="border-b">
            <CardTitle>Open enquiries by channel</CardTitle>
          </CardHeader>
          <CardContent className="pt-5">
            <ChannelBreakdown channels={channels} />
          </CardContent>
        </Card>
        <Card className="overflow-hidden">
          <CardHeader className="border-b">
            <CardTitle>{user.isOwner ? 'Who is handling what' : 'Your team'}</CardTitle>
          </CardHeader>
          <StaffTable staff={staff} />
        </Card>
      </div>
    </div>
  );
}

interface TotalCardProps {
  label: string;
  value: number;
  view: View;
  icon: LucideIcon;
  isUrgent?: boolean;
}

function TotalCard({ label, value, view, icon: Icon, isUrgent }: TotalCardProps) {
  const isAlert = isUrgent && value > 0;
  return (
    <Link
      to={`/inbox?view=${view}`}
      className={cn(
        'group flex items-start justify-between gap-3 rounded-xl border bg-card p-5 shadow-xs outline-none transition-all hover:-translate-y-0.5 hover:shadow-md focus-visible:ring-[3px] focus-visible:ring-ring/50',
        isAlert && 'border-destructive/30 bg-destructive/5',
      )}
    >
      <div>
        <p className="text-sm text-muted-foreground">{label}</p>
        <p
          className={cn(
            'mt-2 text-3xl font-semibold tracking-tight tabular-nums',
            isAlert && 'text-destructive',
          )}
        >
          {value}
        </p>
      </div>
      <span
        className={cn(
          'flex size-9 shrink-0 items-center justify-center rounded-lg bg-primary/10 text-primary',
          isAlert && 'bg-destructive/10 text-destructive',
        )}
      >
        <Icon className="size-4.5" />
      </span>
    </Link>
  );
}
