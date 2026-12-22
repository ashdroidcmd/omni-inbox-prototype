import { Avatar } from '@/components/ui/avatar';
import { Badge } from '@/components/ui/badge';
import { Table, TableCell, TableHead, TableRow } from '@/components/ui/table';
import type { StaffWork } from '../types';

export function StaffTable({ staff }: { staff: StaffWork[] }) {
  return (
    <Table>
      <thead>
        <TableRow>
          <TableHead className="pl-5">Name</TableHead>
          <TableHead>Branch</TableHead>
          <TableHead className="text-right">Open</TableHead>
          <TableHead className="pr-5 text-right">Needs reply</TableHead>
        </TableRow>
      </thead>
      <tbody>
        {staff.map(({ id, name, avatarUrl, branchName, isAway, open, waitingForReply }) => (
          <TableRow key={id}>
            <TableCell className="pl-5 font-medium">
              <span className="flex items-center gap-2.5">
                <Avatar name={name} src={avatarUrl} className="size-7 text-[10px]" />
                {name} {isAway && <Badge variant="warning">Away</Badge>}
              </span>
            </TableCell>
            <TableCell>{branchName}</TableCell>
            <TableCell className="text-right tabular-nums">{open}</TableCell>
            <TableCell className="pr-5 text-right tabular-nums">{waitingForReply}</TableCell>
          </TableRow>
        ))}
      </tbody>
    </Table>
  );
}
