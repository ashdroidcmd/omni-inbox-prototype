import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { BrowserRouter, Navigate, Route, Routes } from 'react-router';
import { Toaster } from 'sonner';
import { RequireAuth, RequireOwner } from '@/features/auth/components/RequireAuth';
import { LoginPage } from '@/features/auth/LoginPage';
import { ConnectionsPage } from '@/features/connections/ConnectionsPage';
import { InboxPage } from '@/features/inbox/InboxPage';
import { ProfilePage } from '@/features/profile/ProfilePage';
import { OverviewPage } from '@/features/overview/OverviewPage';
import { SimulatorPage } from '@/features/simulator/SimulatorPage';
import { UsersPage } from '@/features/users/UsersPage';
import { ApiError } from '@/lib/api-client';
import { ThemeProvider, useTheme } from '@/lib/theme';
import { AppLayout } from './AppLayout';

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      // A 4xx answer will not change by asking again.
      retry: (failures, error) =>
        failures < 2 && !(error instanceof ApiError && error.status >= 400 && error.status < 500),
    },
  },
});

export function App() {
  return (
    <ThemeProvider>
      <QueryClientProvider client={queryClient}>
        <BrowserRouter>
          <Routes>
            <Route path="/login" element={<LoginPage />} />
            <Route element={<RequireAuth />}>
              <Route element={<AppLayout />}>
                <Route path="/inbox/:conversationId?" element={<InboxPage />} />
                <Route path="/simulator" element={<SimulatorPage />} />
                <Route path="/overview" element={<OverviewPage />} />
                <Route path="/profile" element={<ProfilePage />} />
                <Route element={<RequireOwner />}>
                  <Route path="/users" element={<UsersPage />} />
                  <Route path="/connections" element={<ConnectionsPage />} />
                </Route>
              </Route>
            </Route>
            <Route path="*" element={<Navigate to="/inbox" replace />} />
          </Routes>
        </BrowserRouter>
        <ThemedToaster />
      </QueryClientProvider>
    </ThemeProvider>
  );
}

function ThemedToaster() {
  const { theme } = useTheme();
  return <Toaster theme={theme} position="top-center" duration={2500} richColors />;
}
