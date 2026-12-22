import { formatDateTime } from '@/lib/format-time';
import type { Activity } from '../types';

function describe({ type, userName, detail }: Activity) {
  switch (type) {
    case 'CLAIMED':
      return `${userName} claimed this`;
    case 'TAKEN_OVER':
      return `${userName} took over from ${detail}`;
    case 'ASSIGNED':
      return `${userName} assigned this to ${detail}`;
    case 'MOVED':
      return `${userName} sent this to ${detail}`;
    case 'NOTE':
      return `${userName} added a note`;
    case 'RESOLVED':
      return `${userName} marked this resolved`;
    case 'REOPENED':
      return 'Reopened by a new customer message';
  }
}

export function ActivityList({ activities }: { activities: Activity[] }) {
  if (activities.length === 0) {
    return <p className="text-sm text-muted-foreground">Nothing has happened yet.</p>;
  }
  return (
    <ol className="space-y-4">
      {activities.map((activity) => (
        <li key={activity.id} className="text-sm">
          <p>{describe(activity)}</p>
          {activity.type === 'NOTE' && (
            <p className="mt-1 rounded-md bg-warning/10 px-2.5 py-2 break-words whitespace-pre-wrap">
              {activity.detail}
            </p>
          )}
          <p className="mt-0.5 text-xs text-muted-foreground">
            {formatDateTime(activity.createdAt)}
          </p>
        </li>
      ))}
    </ol>
  );
}
