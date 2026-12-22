import { Camera, Save, Trash2 } from 'lucide-react';
import { useRef, useState, type FormEvent } from 'react';
import { toast } from 'sonner';
import { Avatar } from '@/components/ui/avatar';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { useCurrentUser } from '@/features/auth/hooks/useAccount';
import { resizeToAvatar, useRemoveAvatar, useSetAvatar, useUpdateProfile } from './api';

export function ProfilePage() {
  const user = useCurrentUser();

  return (
    <div className="w-full min-w-0 space-y-6 p-4 md:p-6 lg:p-8">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight">Your profile</h1>
        <p className="mt-1 text-sm text-muted-foreground">
          Your name, title and photo appear next to your replies in the inbox.
        </p>
      </div>

      <div className="grid grid-cols-[repeat(auto-fit,minmax(min(100%,22rem),1fr))] items-start gap-6">
        <PhotoCard />
        <DetailsCard key={user.id} />
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Account</CardTitle>
          <CardDescription>Only an owner can change these.</CardDescription>
        </CardHeader>
        <CardContent>
          <dl className="grid gap-4 text-sm sm:grid-cols-4">
            <ReadOnly label="Workspace" value={user.tenant.name} />
            <ReadOnly label="Username" value={user.username} />
            <ReadOnly
              label="Role"
              value={<Badge variant={user.isOwner ? 'default' : 'secondary'}>{user.isOwner ? 'Owner' : 'Staff'}</Badge>}
            />
            <ReadOnly label="Branch" value={user.branch?.name ?? 'All branches'} />
          </dl>
        </CardContent>
      </Card>
    </div>
  );
}

function ReadOnly({ label, value }: { label: string; value: React.ReactNode }) {
  return (
    <div>
      <dt className="text-muted-foreground">{label}</dt>
      <dd className="mt-1 font-medium">{value}</dd>
    </div>
  );
}

function PhotoCard() {
  const user = useCurrentUser();
  const setAvatar = useSetAvatar();
  const removeAvatar = useRemoveAvatar();
  const fileInput = useRef<HTMLInputElement>(null);
  const isBusy = setAvatar.isPending || removeAvatar.isPending;

  async function handleFile(file: File | undefined) {
    if (!file) return;
    try {
      setAvatar.mutate(await resizeToAvatar(file));
    } catch (error) {
      toast.error((error as Error).message);
    } finally {
      // Lets the same file be chosen again.
      if (fileInput.current) fileInput.current.value = '';
    }
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle>Photo</CardTitle>
        <CardDescription>A clear photo of your face helps customers and teammates.</CardDescription>
      </CardHeader>
      <CardContent className="flex flex-wrap items-center gap-5">
        <Avatar
          name={user.fullName}
          src={user.avatarUrl}
          className="size-24 text-2xl"
        />
        <div className="flex flex-col gap-2">
          <input
            ref={fileInput}
            type="file"
            accept="image/png,image/jpeg,image/webp"
            className="sr-only"
            aria-label="Upload a photo"
            onChange={({ target }) => void handleFile(target.files?.[0])}
          />
          <Button onClick={() => fileInput.current?.click()} disabled={isBusy}>
            <Camera /> {user.avatarUrl ? 'Change photo' : 'Upload photo'}
          </Button>
          {user.avatarUrl && (
            <Button variant="ghost" onClick={() => removeAvatar.mutate()} disabled={isBusy}>
              <Trash2 /> Remove photo
            </Button>
          )}
          <p className="text-xs text-muted-foreground">PNG, JPEG or WebP. Cropped to a square.</p>
        </div>
      </CardContent>
    </Card>
  );
}

function DetailsCard() {
  const user = useCurrentUser();
  const update = useUpdateProfile();
  const [fields, setFields] = useState({
    firstName: user.profile?.firstName ?? '',
    lastName: user.profile?.lastName ?? '',
    email: user.email,
    jobTitle: user.profile?.jobTitle ?? '',
    phone: user.profile?.phone ?? '',
  });

  const field = (name: keyof typeof fields) => ({
    id: name,
    value: fields[name],
    onChange: ({ target }: { target: HTMLInputElement }) =>
      setFields((current) => ({ ...current, [name]: target.value })),
  });

  function handleSubmit(event: FormEvent) {
    event.preventDefault();
    update.mutate(fields);
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle>Details</CardTitle>
      </CardHeader>
      <CardContent>
        <form onSubmit={handleSubmit} className="space-y-4">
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
            <Label htmlFor="jobTitle">Job title</Label>
            <Input maxLength={64} placeholder="Service advisor" {...field('jobTitle')} />
          </div>
          <div className="grid gap-3 sm:grid-cols-2">
            <div className="space-y-2">
              <Label htmlFor="email">Email</Label>
              <Input required type="email" maxLength={254} {...field('email')} />
            </div>
            <div className="space-y-2">
              <Label htmlFor="phone">Phone</Label>
              <Input type="tel" maxLength={20} placeholder="+63 917 555 0100" {...field('phone')} />
            </div>
          </div>
          <Button type="submit" disabled={update.isPending}>
            <Save /> {update.isPending ? 'Saving…' : 'Save changes'}
          </Button>
        </form>
      </CardContent>
    </Card>
  );
}
