import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { CustomerMessageForm } from './components/CustomerMessageForm';
import { ResetDemoCard } from './components/ResetDemoCard';

export function SimulatorPage() {
  return (
    <div className="w-full max-w-3xl space-y-6 p-4 md:p-6 lg:p-8">
      <h1 className="text-2xl font-semibold tracking-tight">Simulator</h1>
      <Card>
        <CardHeader>
          <CardTitle>Send a message as a customer</CardTitle>
          <CardDescription>
            This stands in for the real channels. Nothing leaves this app.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <CustomerMessageForm />
        </CardContent>
      </Card>
      <ResetDemoCard />
    </div>
  );
}
