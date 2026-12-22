import { LoaderCircle, Plug } from 'lucide-react';
import { useState, type FormEvent } from 'react';
import { ChannelIcon } from '@/components/ChannelIcon';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { CHANNELS, type Channel } from '@/config/channels';
import type { Branch } from '@/features/auth/types';
import { CHANNEL_SETUP } from '../channel-setup';
import { BranchSelect } from './BranchSelect';

interface ConnectAccountFormProps {
  channel: Channel;
  branches: Branch[];
  onConnect: (name: string, branchId: string | null) => void;
}

/** Pretends to hand over to the provider's sign-in, then saves the account. */
export function ConnectAccountForm({ channel, branches, onConnect }: ConnectAccountFormProps) {
  const setup = CHANNEL_SETUP[channel];
  const [name, setName] = useState('');
  const [branchId, setBranchId] = useState<string | null>(null);
  const [isConnecting, setIsConnecting] = useState(false);

  function handleSubmit(event: FormEvent) {
    event.preventDefault();
    setIsConnecting(true);
    // Stands in for the provider's sign-in and permission screen.
    setTimeout(() => {
      setIsConnecting(false);
      onConnect(name.trim(), branchId);
    }, 1200);
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-5 p-4">
      <div className="flex items-center gap-3 rounded-lg border bg-muted/40 p-3">
        <ChannelIcon channel={channel} className="size-9 [&_svg]:size-5" />
        <div className="min-w-0">
          <p className="font-medium">{CHANNELS[channel].label}</p>
          <p className="text-xs text-muted-foreground">{setup.connectHint}</p>
        </div>
      </div>

      <div className="space-y-2">
        <Label htmlFor="account-name">{setup.accountLabel}</Label>
        <Input
          id="account-name"
          required
          maxLength={80}
          placeholder={setup.accountExample}
          value={name}
          onChange={({ target }) => setName(target.value)}
        />
      </div>

      <div className="space-y-2">
        <Label htmlFor="account-branch">Send its messages to</Label>
        <BranchSelect id="account-branch" branches={branches} value={branchId} onChange={setBranchId} />
        <p className="text-xs text-muted-foreground">
          Pick a branch when this account belongs to one location. Shared company accounts go to
          Unsorted, and staff move each enquiry.
        </p>
      </div>

      <Button type="submit" className="w-full" disabled={isConnecting || !name.trim()}>
        {isConnecting ? (
          <>
            <LoaderCircle className="animate-spin" /> Waiting for {setup.provider}…
          </>
        ) : (
          <>
            <Plug /> Connect with {setup.provider}
          </>
        )}
      </Button>
    </form>
  );
}
