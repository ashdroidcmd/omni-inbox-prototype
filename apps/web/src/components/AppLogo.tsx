import { Inbox } from 'lucide-react';

export function AppLogo() {
  return (
    <span className="flex size-8 shrink-0 items-center justify-center rounded-md bg-primary text-primary-foreground ring-1 ring-white/30">
      <Inbox className="size-4.5" />
    </span>
  );
}
