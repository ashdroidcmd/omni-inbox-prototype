import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import type { Branch } from '@/features/auth/types';
import { UNSORTED } from '@/features/inbox/utils/filters';

interface BranchSelectProps {
  id?: string;
  branches: Branch[];
  value: string | null;
  onChange: (branchId: string | null) => void;
  className?: string;
}

export function BranchSelect({ id, branches, value, onChange, className }: BranchSelectProps) {
  return (
    <Select
      value={value ?? UNSORTED}
      onValueChange={(next) => onChange(next === UNSORTED ? null : next)}
    >
      <SelectTrigger id={id} className={className}>
        <SelectValue />
      </SelectTrigger>
      <SelectContent>
        <SelectItem value={UNSORTED}>Unsorted</SelectItem>
        {branches.map(({ id, name }) => (
          <SelectItem key={id} value={id}>
            {name}
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
  );
}
