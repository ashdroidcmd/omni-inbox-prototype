import { X } from 'lucide-react';
import { Dialog } from 'radix-ui';
import type { ReactNode } from 'react';

export const Sheet = Dialog.Root;
export const SheetTrigger = Dialog.Trigger;

export function SheetContent({ title, children }: { title: string; children: ReactNode }) {
  return (
    <Dialog.Portal>
      <Dialog.Overlay className="fixed inset-0 z-50 bg-black/40 data-[state=open]:animate-in data-[state=open]:fade-in-0" />
      <Dialog.Content
        aria-describedby={undefined}
        className="fixed inset-y-0 right-0 z-50 flex w-80 max-w-[90vw] flex-col border-l bg-background shadow-lg data-[state=open]:animate-in data-[state=open]:slide-in-from-right"
      >
        <div className="flex h-14 shrink-0 items-center justify-between border-b px-4">
          <Dialog.Title className="font-semibold">{title}</Dialog.Title>
          <Dialog.Close
            aria-label="Close"
            className="cursor-pointer rounded-sm p-1 outline-none hover:bg-accent focus-visible:ring-[3px] focus-visible:ring-ring/50"
          >
            <X className="size-4" />
          </Dialog.Close>
        </div>
        <div className="min-h-0 flex-1 overflow-y-auto">{children}</div>
      </Dialog.Content>
    </Dialog.Portal>
  );
}
