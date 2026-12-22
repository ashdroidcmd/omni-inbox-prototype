import { Avatar } from '@/components/ui/avatar';
import { DEMO_PASSWORD, DEMO_WORKSPACES } from '../demo-accounts';
import type { Credentials } from '../types';

export function DemoAccounts({ onSelect }: { onSelect: (credentials: Credentials) => void }) {
  return (
    <section className="space-y-4 border-t pt-5">
      <div>
        <h2 className="text-sm font-medium">Demo accounts</h2>
        <p className="mt-1 text-sm text-muted-foreground">
          Pick one to fill in the form. The password is {DEMO_PASSWORD}.
        </p>
      </div>
      {DEMO_WORKSPACES.map(({ workspace, businessName, accounts }) => (
        <div key={workspace}>
          <h3 className="text-xs font-medium text-muted-foreground">{businessName}</h3>
          <div className="mt-2 grid grid-cols-2 gap-2">
            {accounts.map(({ username, name, description }) => (
              <button
                key={username}
                type="button"
                onClick={() => onSelect({ workspace, username, password: DEMO_PASSWORD })}
                className="flex cursor-pointer items-center gap-2 rounded-lg border p-2 text-left outline-none hover:bg-accent focus-visible:ring-[3px] focus-visible:ring-ring/50"
              >
                <Avatar name={name} />
                <span className="min-w-0">
                  <span className="block truncate text-sm font-medium">{name}</span>
                  <span className="block truncate text-xs text-muted-foreground">
                    {description}
                  </span>
                </span>
              </button>
            ))}
          </div>
        </div>
      ))}
    </section>
  );
}
