import { useQuery } from '@tanstack/react-query';
import { REFRESH_MS } from '@/config/app';
import { api } from '@/lib/api-client';
import type { Overview } from './types';

export function useOverview() {
  return useQuery({
    queryKey: ['overview'],
    queryFn: () => api.get<Overview>('/overview'),
    refetchInterval: REFRESH_MS,
  });
}
