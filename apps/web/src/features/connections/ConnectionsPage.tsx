import { CircleAlert, FlaskConical, Plus, RotateCcw, Trash2 } from 'lucide-react';
import { useState } from 'react';
import { toast } from 'sonner';
import { ChannelIcon } from '@/components/ChannelIcon';
import { StatusMessage } from '@/components/StatusMessage';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Sheet, SheetContent } from '@/components/ui/sheet';
import { CHANNEL_KEYS, CHANNELS, type Channel } from '@/config/channels';
import type { Branch } from '@/features/auth/types';
import { useCurrentUser } from '@/features/auth/hooks/useAccount';
import { useBranches } from '@/features/inbox/hooks/useConversations';
import { CHANNEL_SETUP } from './channel-setup';
import { BranchSelect } from './components/BranchSelect';
import { ConnectAccountForm } from './components/ConnectAccountForm';
import { useConnections, type ConnectedAccount } from './store';

export function ConnectionsPage() {
  const { tenant } = useCurrentUser();
  const { data: branches, error } = useBranches();
  const connections = useConnections(tenant.id, branches);
  const [connecting, setConnecting] = useState<Channel | null>(null);

  if (!branches || !connections.accounts) {
    return (
      <StatusMessage
        title={error ? "Connections couldn't be loaded" : 'Loading connections…'}
        description={error?.message}
      />
    );
  }
  const { accounts } = connections;

  return (
    <div className="w-full min-w-0 space-y-6 p-4 md:p-6 lg:p-8">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight">Connections</h1>
          <p className="mt-1 text-sm text-muted-foreground">
            Link your business accounts and choose which branch receives each one's messages.
          </p>
        </div>
        <Button
          variant="outline"
          onClick={() => {
            connections.reset();
            toast.success('Connections reset to the demo accounts.');
          }}
        >
          <RotateCcw /> Reset demo accounts
        </Button>
      </div>

      <div className="flex items-start gap-3 rounded-lg border border-warning/30 bg-warning/10 p-3 text-sm">
        <FlaskConical className="mt-0.5 size-4 shrink-0 text-warning" />
        <p>
          <span className="font-medium">Prototype mockup.</span> No real accounts are connected and
          nothing is sent to Facebook, Instagram, WhatsApp or email providers. Changes are saved in
          this browser only. Use the Simulator to send test messages.
        </p>
      </div>

      <div className="grid grid-cols-[repeat(auto-fit,minmax(min(100%,24rem),1fr))] gap-6">
        {CHANNEL_KEYS.map((channel) => (
          <ChannelCard
            key={channel}
            channel={channel}
            branches={branches}
            accounts={accounts.filter((account) => account.channel === channel)}
            onAdd={() => setConnecting(channel)}
            onSetBranch={connections.setBranch}
            onReconnect={(account) => {
              connections.reconnect(account.id);
              toast.success(`${account.name} is connected again.`);
            }}
            onRemove={(account) => {
              connections.remove(account.id);
              toast.success(`${account.name} was disconnected.`);
            }}
          />
        ))}
      </div>

      <Sheet open={connecting !== null} onOpenChange={(open) => !open && setConnecting(null)}>
        {connecting && (
          <SheetContent title="Connect an account">
            <ConnectAccountForm
              channel={connecting}
              branches={branches}
              onConnect={(name, branchId) => {
                connections.add({ channel: connecting, name, branchId });
                setConnecting(null);
                toast.success(`${name} is connected.`);
              }}
            />
          </SheetContent>
        )}
      </Sheet>
    </div>
  );
}

interface ChannelCardProps {
  channel: Channel;
  branches: Branch[];
  accounts: ConnectedAccount[];
  onAdd: () => void;
  onSetBranch: (id: string, branchId: string | null) => void;
  onReconnect: (account: ConnectedAccount) => void;
  onRemove: (account: ConnectedAccount) => void;
}

function ChannelCard({
  channel,
  branches,
  accounts,
  onAdd,
  onSetBranch,
  onReconnect,
  onRemove,
}: ChannelCardProps) {
  const problems = accounts.filter(({ status }) => status === 'needs-attention').length;

  return (
    <Card
      role="region"
      aria-label={CHANNELS[channel].label}
      className="flex flex-col overflow-hidden"
    >
      <CardHeader className="flex-row items-start gap-3 border-b">
        <ChannelIcon channel={channel} className="size-10 [&_svg]:size-5" />
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-2">
            <CardTitle>{CHANNELS[channel].label}</CardTitle>
            {accounts.length === 0 ? (
              <Badge variant="secondary">Not connected</Badge>
            ) : problems > 0 ? (
              <Badge variant="warning">Needs attention</Badge>
            ) : (
              <Badge variant="success">
                {accounts.length} connected
              </Badge>
            )}
          </div>
          <CardDescription className="mt-1">{CHANNEL_SETUP[channel].description}</CardDescription>
        </div>
      </CardHeader>

      <CardContent className="flex flex-1 flex-col gap-3 pt-4">
        {accounts.length === 0 ? (
          <p className="py-2 text-sm text-muted-foreground">No accounts yet.</p>
        ) : (
          <ul className="divide-y">
            {accounts.map((account) => (
              <li key={account.id} className="flex flex-wrap items-center gap-3 py-2.5">
                <span
                  className={
                    account.status === 'connected'
                      ? 'size-2 shrink-0 rounded-full bg-success'
                      : 'size-2 shrink-0 rounded-full bg-warning'
                  }
                  aria-hidden
                />
                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm font-medium" title={account.name}>
                    {account.name}
                  </p>
                  {account.status === 'needs-attention' && (
                    <p className="flex items-center gap-1 text-xs text-warning">
                      <CircleAlert className="size-3" /> Permission expired.{' '}
                      <button
                        type="button"
                        className="cursor-pointer font-medium underline underline-offset-2"
                        onClick={() => onReconnect(account)}
                      >
                        Reconnect
                      </button>
                    </p>
                  )}
                </div>
                <BranchSelect
                  branches={branches}
                  value={account.branchId}
                  onChange={(branchId) => onSetBranch(account.id, branchId)}
                  className="h-8 w-44"
                />
                <Button
                  variant="ghost"
                  size="icon"
                  className="size-8 text-muted-foreground hover:text-destructive"
                  aria-label={`Disconnect ${account.name}`}
                  title="Disconnect"
                  onClick={() => onRemove(account)}
                >
                  <Trash2 />
                </Button>
              </li>
            ))}
          </ul>
        )}
        <Button variant="outline" size="sm" className="mt-auto self-start" onClick={onAdd}>
          <Plus /> Connect {accounts.length > 0 ? 'another' : 'an account'}
        </Button>
      </CardContent>
    </Card>
  );
}
