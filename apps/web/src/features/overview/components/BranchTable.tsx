import { Link } from 'react-router';
import { Table, TableCell, TableHead, TableRow } from '@/components/ui/table';
import { UNSORTED, type View } from '@/features/inbox/utils/filters';
import { formatMinutes } from '@/lib/format-time';
import { cn } from '@/lib/utils';
import type { BranchWork } from '../types';

const COLUMNS: {
  key: 'open' | 'unclaimed' | 'overdue' | 'needsCover';
  label: string;
  view: View;
}[] = [
  { key: 'overdue', label: 'Overdue', view: 'overdue' },
  { key: 'unclaimed', label: 'Unclaimed', view: 'unclaimed' },
  { key: 'needsCover', label: 'Needs cover', view: 'cover' },
  { key: 'open', label: 'All open', view: 'open' },
];

export function BranchTable({ branches }: { branches: BranchWork[] }) {
  return (
    <Table>
      <thead>
        <TableRow>
          <TableHead className="pl-5">Branch</TableHead>
          {COLUMNS.map(({ key, label }) => (
            <TableHead key={key} className="text-right">
              {label}
            </TableHead>
          ))}
          <TableHead className="pr-5 text-right">Typical first reply</TableHead>
        </TableRow>
      </thead>
      <tbody>
        {branches.map((branch) => (
          <TableRow key={branch.name}>
            <TableCell className="pl-5 font-medium">{branch.name}</TableCell>
            {COLUMNS.map(({ key, label, view }) => (
              <TableCell key={key} className="text-right tabular-nums">
                {branch[key] === 0 ? (
                  <span className="px-2 text-muted-foreground">0</span>
                ) : (
                  <Link
                    to={`/inbox?view=${view}&branch=${branch.id ?? UNSORTED}`}
                    aria-label={`${branch[key]} ${label.toLowerCase()} in ${branch.name}`}
                    className={cn(
                      'rounded-md px-2 py-1 font-medium underline decoration-border underline-offset-4 hover:bg-accent',
                      key === 'overdue' && 'text-destructive',
                    )}
                  >
                    {branch[key]}
                  </Link>
                )}
              </TableCell>
            ))}
            <TableCell className="pr-5 text-right tabular-nums">
              {branch.medianFirstReplyMinutes === null
                ? 'No replies yet'
                : formatMinutes(branch.medianFirstReplyMinutes)}
            </TableCell>
          </TableRow>
        ))}
      </tbody>
    </Table>
  );
}
