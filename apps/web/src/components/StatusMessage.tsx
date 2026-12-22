import type { ReactNode } from 'react';

interface StatusMessageProps {
  title: string;
  description?: string;
  action?: ReactNode;
}

/** Centred text for loading, empty and error states. */
export function StatusMessage({ title, description, action }: StatusMessageProps) {
  return (
    <div className="flex h-full flex-col items-center justify-center gap-1 p-8 text-center">
      <p className="font-medium">{title}</p>
      {description && <p className="max-w-xs text-sm text-muted-foreground">{description}</p>}
      {action && <div className="mt-3">{action}</div>}
    </div>
  );
}
