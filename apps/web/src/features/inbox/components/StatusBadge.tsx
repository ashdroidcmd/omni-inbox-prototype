import { Badge } from '@/components/ui/badge';
import type { ConversationSummary } from '../types';

type StatusFields = Pick<ConversationSummary, 'status' | 'owner' | 'needsCover'>;

export function StatusBadge({ status, owner, needsCover }: StatusFields) {
  if (status === 'RESOLVED') return <Badge variant="success">Resolved</Badge>;
  if (needsCover) return <Badge variant="warning">Needs cover</Badge>;
  if (!owner) return <Badge>Unclaimed</Badge>;
  if (status === 'WAITING_ON_CUSTOMER') return <Badge variant="secondary">Replied</Badge>;
  return <Badge variant="secondary">Needs reply</Badge>;
}
