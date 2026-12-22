import { Navigate, Outlet } from 'react-router';
import { StatusMessage } from '@/components/StatusMessage';
import { Button } from '@/components/ui/button';
import { useAccount, useCurrentUser } from '../hooks/useAccount';

export function RequireAuth() {
  const { user, isPending, error, refetch } = useAccount();

  if (isPending) return <FullPage title="Loading your account…" />;
  if (error && !user) {
    return (
      <FullPage
        title="Unable to reach the server"
        description={error.message}
        action={<Button onClick={() => void refetch()}>Try again</Button>}
      />
    );
  }
  if (!user) return <Navigate to="/login" replace />;
  return <Outlet />;
}

export function RequireOwner() {
  const { isOwner } = useCurrentUser();
  return isOwner ? <Outlet /> : <Navigate to="/inbox" replace />;
}

function FullPage(props: Parameters<typeof StatusMessage>[0]) {
  return (
    <div className="h-dvh">
      <StatusMessage {...props} />
    </div>
  );
}
