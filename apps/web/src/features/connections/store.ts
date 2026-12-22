import { useCallback, useEffect, useState } from 'react';
import type { Channel } from '@/config/channels';
import type { Branch } from '@/features/auth/types';

/**
 * MOCKUP ONLY. Nothing here talks to Meta, Google or any provider: accounts
 * are kept in this browser's localStorage. A real version would store each
 * connection on the server with its provider token, and the channel webhook
 * would read `branchId` to route incoming messages.
 */
export interface ConnectedAccount {
  id: string;
  channel: Channel;
  /** Page name, phone number, inbox address or site. */
  name: string;
  /** Where its messages go. Null sends them to Unsorted. */
  branchId: string | null;
  status: 'connected' | 'needs-attention';
  connectedAt: string;
}

const storageKey = (tenantId: string) => `omni-inbox-connections-${tenantId}`;

function defaultAccounts(branches: Branch[]): ConnectedAccount[] {
  const at = new Date().toISOString();
  const account = (
    channel: Channel,
    name: string,
    branchId: string | null,
    status: ConnectedAccount['status'] = 'connected',
  ): ConnectedAccount => ({ id: crypto.randomUUID(), channel, name, branchId, status, connectedAt: at });

  return [
    // One WhatsApp number per branch, so every message knows its branch.
    ...branches.map(({ id }, index) =>
      account('WHATSAPP', `+63 917 555 01${String(index + 1).padStart(2, '0')}`, id),
    ),
    // Shared company accounts: the branch is unknown until staff read the message.
    account('VIBER', 'Company Viber chat', null),
    account('MESSENGER', 'Company Facebook page', null),
    account('INSTAGRAM', '@company.official', null, 'needs-attention'),
    ...branches.map(({ id, name }) =>
      account('EMAIL', `${name.toLowerCase().replace(/\s+/g, '')}@example.com`, id),
    ),
    account('WEBSITE', 'Website contact form', null),
  ];
}

export function useConnections(tenantId: string, branches: Branch[] | undefined) {
  const [accounts, setAccounts] = useState<ConnectedAccount[] | null>(null);

  useEffect(() => {
    if (!branches) return;
    const saved = localStorage.getItem(storageKey(tenantId));
    setAccounts(saved ? (JSON.parse(saved) as ConnectedAccount[]) : defaultAccounts(branches));
  }, [tenantId, branches]);

  const save = useCallback(
    (update: (current: ConnectedAccount[]) => ConnectedAccount[]) =>
      setAccounts((current) => {
        const next = update(current ?? []);
        localStorage.setItem(storageKey(tenantId), JSON.stringify(next));
        return next;
      }),
    [tenantId],
  );

  return {
    accounts,
    add: (input: Pick<ConnectedAccount, 'channel' | 'name' | 'branchId'>) =>
      save((current) => [
        ...current,
        {
          ...input,
          id: crypto.randomUUID(),
          status: 'connected',
          connectedAt: new Date().toISOString(),
        },
      ]),
    setBranch: (id: string, branchId: string | null) =>
      save((current) => current.map((a) => (a.id === id ? { ...a, branchId } : a))),
    reconnect: (id: string) =>
      save((current) =>
        current.map((a) => (a.id === id ? { ...a, status: 'connected' as const } : a)),
      ),
    remove: (id: string) => save((current) => current.filter((a) => a.id !== id)),
    reset: () => {
      localStorage.removeItem(storageKey(tenantId));
      if (branches) setAccounts(defaultAccounts(branches));
    },
  };
}
