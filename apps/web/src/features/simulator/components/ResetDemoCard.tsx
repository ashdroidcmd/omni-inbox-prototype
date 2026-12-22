import { useMutation, useQueryClient } from '@tanstack/react-query';
import { RotateCcw } from 'lucide-react';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { Card, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { resetDemo } from '../api';

export function ResetDemoCard() {
  const queryClient = useQueryClient();
  const reset = useMutation({
    mutationFn: resetDemo,
    onSuccess: () => {
      void queryClient.invalidateQueries();
      toast.success('The original demo data is back.');
    },
    onError: (error) => toast.error(error.message),
  });

  return (
    <Card>
      <CardHeader className="gap-3 sm:flex-row sm:items-center sm:justify-between sm:pb-5">
        <div>
          <CardTitle>Reset demo data</CardTitle>
          <CardDescription>
            Removes everything added since the start, for everyone in your business.
          </CardDescription>
        </div>
        <Button variant="outline" onClick={() => reset.mutate()} disabled={reset.isPending}>
          <RotateCcw /> Reset
        </Button>
      </CardHeader>
    </Card>
  );
}
