import { UserPlus } from 'lucide-react';
import { useState, type FormEvent } from 'react';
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
import type { Role } from '@/features/auth/types';
import { useBranches } from '@/features/inbox/hooks/useConversations';
import { useCreateUser } from '../api';

const EMPTY = { firstName: '', lastName: '', username: '', email: '', password: '' };

export function AddUserForm({ onDone }: { onDone: () => void }) {
  const { data: branches = [] } = useBranches();
  const createUser = useCreateUser();
  const [fields, setFields] = useState(EMPTY);
  const [role, setRole] = useState<Role>('STAFF');
  const [branchId, setBranchId] = useState('');

  const field = (name: keyof typeof EMPTY) => ({
    id: name,
    value: fields[name],
    onChange: ({ target }: { target: HTMLInputElement }) =>
      setFields((current) => ({ ...current, [name]: target.value })),
  });

  function handleSubmit(event: FormEvent) {
    event.preventDefault();
    createUser.mutate(
      { ...fields, role, branchId: role === 'STAFF' ? branchId : undefined },
      {
        onSuccess: () => {
          setFields(EMPTY);
          onDone();
        },
      },
    );
  }

  const needsBranch = role === 'STAFF' && !branchId;

  return (
    <form onSubmit={handleSubmit} className="space-y-4 p-4">
      <div className="grid grid-cols-2 gap-3">
        <div className="space-y-2">
          <Label htmlFor="firstName">First name</Label>
          <Input required maxLength={64} {...field('firstName')} />
        </div>
        <div className="space-y-2">
          <Label htmlFor="lastName">Last name</Label>
          <Input required maxLength={64} {...field('lastName')} />
        </div>
      </div>
      <div className="space-y-2">
        <Label htmlFor="username">Username</Label>
        <Input
          required
          minLength={3}
          maxLength={32}
          pattern="[A-Za-z0-9._\-]+"
          autoComplete="off"
          placeholder="juan"
          {...field('username')}
        />
      </div>
      <div className="space-y-2">
        <Label htmlFor="email">Email</Label>
        <Input required type="email" autoComplete="off" {...field('email')} />
      </div>
      <div className="space-y-2">
        <Label htmlFor="password">Temporary password</Label>
        <Input
          required
          type="password"
          minLength={8}
          maxLength={128}
          autoComplete="new-password"
          {...field('password')}
        />
        <p className="text-xs text-muted-foreground">At least 8 characters. Share it privately.</p>
      </div>

      <div className="space-y-2">
        <Label htmlFor="role">Role</Label>
        <Select value={role} onValueChange={(value) => setRole(value as Role)}>
          <SelectTrigger id="role">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="STAFF">Staff: Inbox and Simulator</SelectItem>
            <SelectItem value="OWNER">Owner: everything, all branches</SelectItem>
          </SelectContent>
        </Select>
      </div>

      {role === 'STAFF' && (
        <div className="space-y-2">
          <Label htmlFor="branch">Branch</Label>
          <Select value={branchId} onValueChange={setBranchId}>
            <SelectTrigger id="branch">
              <SelectValue placeholder="Choose a branch" />
            </SelectTrigger>
            <SelectContent>
              {branches.map(({ id, name }) => (
                <SelectItem key={id} value={id}>
                  {name}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
      )}

      {createUser.error && (
        <p role="alert" className="text-sm text-destructive">
          {createUser.error.message}
        </p>
      )}

      <Button type="submit" className="w-full" disabled={createUser.isPending || needsBranch}>
        <UserPlus /> {createUser.isPending ? 'Adding…' : 'Add user'}
      </Button>
    </form>
  );
}
