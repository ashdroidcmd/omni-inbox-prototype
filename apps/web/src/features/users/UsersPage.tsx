import { UserPlus } from 'lucide-react';
import { useState } from 'react';
import { StatusMessage } from '@/components/StatusMessage';
import { Avatar } from '@/components/ui/avatar';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Sheet, SheetContent, SheetTrigger } from '@/components/ui/sheet';
import { Switch } from '@/components/ui/switch';
import { Table, TableCell, TableHead, TableRow } from '@/components/ui/table';
import { useCurrentUser } from '@/features/auth/hooks/useAccount';
import { getAvatarUrl } from '@/features/auth/types';
import { cn } from '@/lib/utils';
import { useSetUserActive, useUsers, type WorkspaceUser } from './api';
import { AddUserForm } from './components/AddUserForm';

export function UsersPage() {
  const [isAdding, setIsAdding] = useState(false);
  const { data: users, error } = useUsers();

  return (
    <div className="w-full min-w-0 space-y-6 p-4 md:p-6 lg:p-8">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight">Users</h1>
          <p className="mt-1 text-sm text-muted-foreground">
            Staff can use the Inbox and Simulator for their branch. Owners can see everything.
          </p>
        </div>
        <Sheet open={isAdding} onOpenChange={setIsAdding}>
          <SheetTrigger asChild>
            <Button>
              <UserPlus /> Add user
            </Button>
          </SheetTrigger>
          <SheetContent title="Add a user">
            <AddUserForm onDone={() => setIsAdding(false)} />
          </SheetContent>
        </Sheet>
      </div>

      {users ? (
        <Card className="overflow-hidden">
          <CardHeader className="border-b">
            <CardTitle>Everyone in this workspace</CardTitle>
            <CardDescription>
              Turn an account off to stop that person signing in. Their history is kept.
            </CardDescription>
          </CardHeader>
          <UsersTable users={users} />
        </Card>
      ) : (
        <StatusMessage
          title={error ? "Users couldn't be loaded" : 'Loading users…'}
          description={error?.message}
        />
      )}
    </div>
  );
}

function UsersTable({ users }: { users: WorkspaceUser[] }) {
  const me = useCurrentUser();
  const setActive = useSetUserActive();

  return (
    <Table>
      <thead>
        <TableRow>
          <TableHead className="pl-5">Name</TableHead>
          <TableHead>Username</TableHead>
          <TableHead>Role</TableHead>
          <TableHead>Branch</TableHead>
          <TableHead className="pr-5 text-right">Can sign in</TableHead>
        </TableRow>
      </thead>
      <tbody>
        {users.map((user) => {
          const name = user.profile
            ? `${user.profile.firstName} ${user.profile.lastName}`
            : user.username;
          const isOwner = user.role.includes('OWNER');
          const isMe = user.id === me.id;
          return (
            <TableRow key={user.id} className={cn(!user.isActive && 'text-muted-foreground')}>
              <TableCell className="pl-5">
                <div className="flex items-center gap-2.5">
                  <Avatar name={name} src={getAvatarUrl(user)} className={cn(!user.isActive && 'opacity-50')} />
                  <div className="min-w-0">
                    <p className="font-medium">
                      {name} {isMe && <span className="text-muted-foreground">(you)</span>}
                    </p>
                    <p className="text-xs text-muted-foreground">{user.email}</p>
                  </div>
                </div>
              </TableCell>
              <TableCell>{user.username}</TableCell>
              <TableCell>
                <Badge variant={isOwner ? 'default' : 'secondary'}>
                  {isOwner ? 'Owner' : 'Staff'}
                </Badge>
              </TableCell>
              <TableCell>{user.branch?.name ?? 'All branches'}</TableCell>
              <TableCell className="pr-5 text-right">
                <Switch
                  aria-label={`${name} can sign in`}
                  checked={user.isActive}
                  disabled={isMe || setActive.isPending}
                  onCheckedChange={(isActive) => setActive.mutate({ id: user.id, isActive })}
                />
              </TableCell>
            </TableRow>
          );
        })}
      </tbody>
    </Table>
  );
}
