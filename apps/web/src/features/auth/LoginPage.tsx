import { useState, type FormEvent } from 'react';
import { Navigate } from 'react-router';
import { AppLogo } from '@/components/AppLogo';
import { ChannelIcon } from '@/components/ChannelIcon';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { APP_NAME } from '@/config/app';
import { CHANNEL_KEYS } from '@/config/channels';
import { DemoAccounts } from './components/DemoAccounts';
import { useAccount, useSignIn } from './hooks/useAccount';

export function LoginPage() {
  const { user } = useAccount();
  const signIn = useSignIn();
  const [credentials, setCredentials] = useState({ workspace: '', username: '', password: '' });

  if (user) return <Navigate to={user.role.includes('OWNER') ? '/overview' : '/inbox'} replace />;

  function handleSubmit(event: FormEvent) {
    event.preventDefault();
    signIn.mutate(credentials);
  }

  return (
    <main className="grid min-h-dvh lg:grid-cols-2">
      <aside className="hidden flex-col justify-between bg-primary p-10 text-primary-foreground lg:flex">
        <p className="flex items-center gap-2.5 text-lg font-semibold">
          <AppLogo /> {APP_NAME}
        </p>
        <div>
          <h2 className="max-w-md text-4xl font-semibold tracking-tight text-balance">
            Every customer enquiry, in one inbox, with one person on it.
          </h2>
          <div className="mt-8 flex gap-2">
            {CHANNEL_KEYS.map((channel) => (
              <ChannelIcon
                key={channel}
                channel={channel}
                className="size-10 rounded-lg [&_svg]:size-5"
              />
            ))}
          </div>
        </div>
        <p className="text-sm text-primary-foreground/80">
          A prototype. The businesses, staff and customers are fictional.
        </p>
      </aside>

      <div className="flex items-center justify-center p-6">
        <div className="w-full max-w-sm space-y-6">
          <div>
            <h1 className="text-2xl font-semibold tracking-tight">Sign in to {APP_NAME}</h1>
            <p className="mt-1 text-sm text-muted-foreground">Use the account for your business.</p>
          </div>

          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="workspace">Workspace</Label>
              <Input
                id="workspace"
                autoComplete="organization"
                autoCapitalize="none"
                placeholder="Your business, such as torquebay"
                required
                value={credentials.workspace}
                onChange={({ target }) =>
                  setCredentials({ ...credentials, workspace: target.value })
                }
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="username">Username</Label>
              <Input
                id="username"
                autoComplete="username"
                autoCapitalize="none"
                placeholder="Enter your username"
                required
                value={credentials.username}
                onChange={({ target }) =>
                  setCredentials({ ...credentials, username: target.value })
                }
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="password">Password</Label>
              <Input
                id="password"
                type="password"
                autoComplete="current-password"
                placeholder="Enter your password"
                required
                value={credentials.password}
                onChange={({ target }) =>
                  setCredentials({ ...credentials, password: target.value })
                }
              />
            </div>
            {signIn.error && (
              <p role="alert" className="text-sm text-destructive">
                {signIn.error.message}
              </p>
            )}
            <Button type="submit" className="w-full" disabled={signIn.isPending}>
              {signIn.isPending ? 'Signing in…' : 'Sign in'}
            </Button>
          </form>

          <DemoAccounts onSelect={setCredentials} />
        </div>
      </div>
    </main>
  );
}
