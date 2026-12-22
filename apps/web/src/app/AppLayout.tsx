import { ChartColumn, Inbox, LogOut, PanelLeft, Plug, Send, Users } from 'lucide-react';
import { useState } from 'react';
import { NavLink, Outlet } from 'react-router';
import { AppLogo } from '@/components/AppLogo';
import { ThemeToggle } from '@/components/ThemeToggle';
import { NotificationBell } from '@/features/notifications/NotificationBell';
import { NotificationsProvider } from '@/features/notifications/NotificationsProvider';
import { Avatar } from '@/components/ui/avatar';
import { Button } from '@/components/ui/button';
import { Label } from '@/components/ui/label';
import { Switch } from '@/components/ui/switch';
import { APP_NAME } from '@/config/app';
import { useCurrentUser, useSetAway, useSignOut } from '@/features/auth/hooks/useAccount';
import { cn } from '@/lib/utils';

const NAV_ITEMS = [
  { to: '/overview', label: 'Overview', icon: ChartColumn },
  { to: '/inbox', label: 'Inbox', icon: Inbox },
  { to: '/simulator', label: 'Simulator', icon: Send },
  { to: '/users', label: 'Users', icon: Users, ownerOnly: true },
  { to: '/connections', label: 'Connections', icon: Plug, ownerOnly: true },
];

const COLLAPSED_KEY = 'omni-inbox-sidebar-collapsed';

export function AppLayout() {
  const [isCollapsed, setIsCollapsed] = useState(() => localStorage.getItem(COLLAPSED_KEY) === '1');
  const toggleSidebar = () =>
    setIsCollapsed((current) => {
      localStorage.setItem(COLLAPSED_KEY, current ? '0' : '1');
      return !current;
    });

  return (
    <NotificationsProvider>
      <div className="flex h-dvh flex-col md:flex-row">
        <Sidebar isCollapsed={isCollapsed} />
        <div className="flex min-h-0 min-w-0 flex-1 flex-col">
          <TopBar isCollapsed={isCollapsed} onToggleSidebar={toggleSidebar} />
          <main className="min-h-0 flex-1 overflow-y-auto">
            <Outlet />
          </main>
        </div>
        <MobileNav />
      </div>
    </NotificationsProvider>
  );
}

function useNavItems() {
  const { isOwner } = useCurrentUser();
  return NAV_ITEMS.filter(({ ownerOnly }) => !ownerOnly || isOwner);
}

function Sidebar({ isCollapsed }: { isCollapsed: boolean }) {
  const user = useCurrentUser();
  const signOut = useSignOut();
  const navItems = useNavItems();

  return (
    <aside
      className={cn(
        'hidden shrink-0 flex-col border-r bg-sidebar transition-[width] duration-200 md:flex',
        isCollapsed ? 'w-16' : 'w-60',
      )}
    >
      <div
        className={cn(
          'flex h-14 items-center gap-2.5 border-b',
          isCollapsed ? 'justify-center' : 'px-4',
        )}
      >
        <AppLogo />
        {!isCollapsed && (
          <div className="min-w-0">
            <p className="font-semibold leading-tight">{APP_NAME}</p>
            <p className="truncate text-xs text-muted-foreground" title={user.tenant.name}>
              {user.tenant.name}
            </p>
          </div>
        )}
      </div>
      <nav className="flex-1 space-y-1 p-2">
        {navItems.map(({ to, label, icon: Icon }) => (
          <NavLink
            key={to}
            to={to}
            title={isCollapsed ? label : undefined}
            aria-label={label}
            className={({ isActive }) =>
              cn(
                'flex h-9 items-center gap-2.5 rounded-md px-2.5 text-sm font-medium text-muted-foreground outline-none transition-colors hover:bg-accent hover:text-foreground focus-visible:ring-[3px] focus-visible:ring-ring/50',
                isCollapsed && 'justify-center px-0',
                isActive && 'bg-accent text-foreground',
              )
            }
          >
            <Icon className="size-4 shrink-0" /> {!isCollapsed && label}
          </NavLink>
        ))}
      </nav>
      <div
        className={cn(
          'flex items-center gap-1.5 border-t p-2',
          isCollapsed && 'flex-col px-2',
        )}
      >
        <NavLink
          to="/profile"
          title="Your profile"
          aria-label="Your profile"
          className={({ isActive }) =>
            cn(
              'flex min-w-0 flex-1 items-center gap-2.5 rounded-md p-1 outline-none hover:bg-accent focus-visible:ring-[3px] focus-visible:ring-ring/50',
              isCollapsed && 'flex-none',
              isActive && 'bg-accent',
            )
          }
        >
          <Avatar name={user.fullName} src={user.avatarUrl} />
          {!isCollapsed && (
            <div className="min-w-0 flex-1">
              <p className="truncate text-sm font-medium">{user.fullName}</p>
              <p className="truncate text-xs text-muted-foreground">
                {user.profile?.jobTitle ??
                  (user.isOwner ? 'Owner' : `Staff, ${user.branch?.name ?? 'no'} branch`)}
              </p>
            </div>
          )}
        </NavLink>
        <Button
          variant="ghost"
          size="icon"
          aria-label="Sign out"
          title="Sign out"
          onClick={() => signOut.mutate()}
        >
          <LogOut />
        </Button>
      </div>
    </aside>
  );
}

interface TopBarProps {
  isCollapsed: boolean;
  onToggleSidebar: () => void;
}

function TopBar({ isCollapsed, onToggleSidebar }: TopBarProps) {
  const user = useCurrentUser();
  const setAway = useSetAway();
  const signOut = useSignOut();
  const toggleLabel = isCollapsed ? 'Expand sidebar' : 'Collapse sidebar';

  return (
    <header className="flex h-14 shrink-0 items-center justify-between gap-3 border-b px-4">
      <div className="flex min-w-0 items-center gap-2">
        <Button
          variant="ghost"
          size="icon"
          aria-label={toggleLabel}
          title={toggleLabel}
          aria-expanded={!isCollapsed}
          className="-ml-2 hidden md:inline-flex"
          onClick={onToggleSidebar}
        >
          <PanelLeft />
        </Button>
        <span className="hidden h-4 w-px bg-border md:block" />
        <p className="truncate text-sm">
          <span className="font-medium">{user.tenant.name}</span>
          <span className="hidden text-muted-foreground sm:inline">
            {user.isOwner ? ', all branches' : `, ${user.branch?.name} and Unsorted`}
          </span>
        </p>
      </div>
      <div className="flex items-center gap-2">
        {!user.isOwner && (
          <>
            <Label
              htmlFor="away"
              // On phones only the switch shows; the label is still read out.
              className={cn(
                'cursor-pointer whitespace-nowrap max-sm:sr-only',
                user.isAway && 'text-warning',
              )}
            >
              {user.isAway ? "You're away" : "I'm away"}
            </Label>
            <Switch
              id="away"
              checked={user.isAway}
              disabled={setAway.isPending}
              onCheckedChange={(isAway) => setAway.mutate(isAway)}
            />
          </>
        )}
        <NotificationBell />
        <ThemeToggle />
        <NavLink to="/profile" aria-label="Your profile" className="md:hidden">
          <Avatar name={user.fullName} src={user.avatarUrl} />
        </NavLink>
        <Button
          variant="ghost"
          size="icon"
          aria-label="Sign out"
          className="md:hidden"
          onClick={() => signOut.mutate()}
        >
          <LogOut />
        </Button>
      </div>
    </header>
  );
}

function MobileNav() {
  const navItems = useNavItems();
  return (
    <nav className="flex shrink-0 border-t bg-sidebar md:hidden">
      {navItems.map(({ to, label, icon: Icon }) => (
        <NavLink
          key={to}
          to={to}
          className={({ isActive }) =>
            cn(
              'flex flex-1 flex-col items-center gap-1 py-2 text-xs font-medium text-muted-foreground',
              isActive && 'text-primary',
            )
          }
        >
          <Icon className="size-5" /> {label}
        </NavLink>
      ))}
    </nav>
  );
}
