import { useMutation, useQueryClient } from '@tanstack/react-query';
import { Send } from 'lucide-react';
import { useState, type FormEvent } from 'react';
import { useNavigate } from 'react-router';
import { toast } from 'sonner';
import { ChannelIcon } from '@/components/ChannelIcon';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { Textarea } from '@/components/ui/textarea';
import { CHANNEL_KEYS, CHANNELS, type Channel } from '@/config/channels';
import { useBranches, useConversations } from '@/features/inbox/hooks/useConversations';
import { UNSORTED } from '@/features/inbox/utils/filters';
import { cn } from '@/lib/utils';
import { sendCustomerMessage } from '../api';

const NEW_CUSTOMER = 'new';

export function CustomerMessageForm() {
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const { data: branches = [] } = useBranches();
  const { data: conversations = [] } = useConversations();

  const [customerId, setCustomerId] = useState(NEW_CUSTOMER);
  const [channel, setChannel] = useState<Channel>('WHATSAPP');
  const [customerName, setCustomerName] = useState('');
  const [customerHandle, setCustomerHandle] = useState('');
  const [branchId, setBranchId] = useState(UNSORTED);
  const [body, setBody] = useState('');

  const existingCustomer = conversations.find(({ id }) => id === customerId);

  const send = useMutation({
    mutationFn: sendCustomerMessage,
    onSuccess: ({ conversationId }) => {
      void queryClient.invalidateQueries({ queryKey: ['conversations'] });
      setBody('');
      toast.success('Message delivered to the inbox.', {
        action: { label: 'Open', onClick: () => navigate(`/inbox/${conversationId}`) },
      });
    },
    onError: (error) => toast.error(error.message),
  });

  function handleSubmit(event: FormEvent) {
    event.preventDefault();
    if (existingCustomer) {
      const { channel, customerName, customerHandle } = existingCustomer;
      send.mutate({ channel, customerName, customerHandle, body });
    } else {
      const branch = branchId === UNSORTED ? undefined : branchId;
      send.mutate({ channel, customerName, customerHandle, branchId: branch, body });
    }
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-5">
      <div className="space-y-2">
        <Label htmlFor="customer">Send as</Label>
        <Select value={existingCustomer?.id ?? NEW_CUSTOMER} onValueChange={setCustomerId}>
          <SelectTrigger id="customer">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value={NEW_CUSTOMER}>A new customer</SelectItem>
            {conversations.map(({ id, customerName, channel, status }) => (
              <SelectItem key={id} value={id}>
                {customerName}, {CHANNELS[channel].label}
                {status === 'RESOLVED' && ' (resolved)'}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>

      {!existingCustomer && (
        <>
          <fieldset>
            <legend className="mb-2 text-sm font-medium">Channel</legend>
            <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
              {CHANNEL_KEYS.map((key) => (
                <button
                  key={key}
                  type="button"
                  aria-pressed={channel === key}
                  onClick={() => setChannel(key)}
                  className={cn(
                    'flex cursor-pointer items-center gap-2 rounded-lg border p-2.5 text-left text-sm outline-none hover:bg-accent focus-visible:ring-[3px] focus-visible:ring-ring/50',
                    channel === key && 'border-primary bg-accent font-medium',
                  )}
                >
                  <ChannelIcon channel={key} /> {CHANNELS[key].label}
                </button>
              ))}
            </div>
          </fieldset>

          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-2">
              <Label htmlFor="name">Customer name</Label>
              <Input
                id="name"
                required
                maxLength={80}
                placeholder="Juan Demo"
                value={customerName}
                onChange={({ target }) => setCustomerName(target.value)}
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="handle">{CHANNELS[channel].handleLabel}</Label>
              <Input
                id="handle"
                required
                maxLength={120}
                placeholder={CHANNELS[channel].handleExample}
                value={customerHandle}
                onChange={({ target }) => setCustomerHandle(target.value)}
              />
            </div>
          </div>

          <div className="space-y-2">
            <Label htmlFor="branch">Branch</Label>
            <Select value={branchId} onValueChange={setBranchId}>
              <SelectTrigger id="branch">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value={UNSORTED}>Not known (goes to Unsorted)</SelectItem>
                {branches.map(({ id, name }) => (
                  <SelectItem key={id} value={id}>
                    {name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
        </>
      )}

      <div className="space-y-2">
        <Label htmlFor="message">Message</Label>
        <Textarea
          id="message"
          required
          maxLength={2000}
          className="min-h-24"
          placeholder="My brakes are squeaking. Can I bring my car in tomorrow?"
          value={body}
          onChange={({ target }) => setBody(target.value)}
        />
      </div>

      <Button type="submit" disabled={send.isPending || !body.trim()}>
        <Send /> Send as customer
      </Button>
    </form>
  );
}
