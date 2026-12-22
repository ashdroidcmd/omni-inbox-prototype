import type { Channel } from '@/config/channels';

export interface WorkCounts {
  open: number;
  unclaimed: number;
  overdue: number;
  needsCover: number;
  medianFirstReplyMinutes: number | null;
}

/** A null id is the Unsorted queue. */
export type BranchWork = WorkCounts & { id: string | null; name: string };

export interface StaffWork {
  id: string;
  name: string;
  avatarUrl: string | null;
  branchName: string | null;
  isAway: boolean;
  open: number;
  waitingForReply: number;
}

export interface Overview {
  totals: WorkCounts;
  branches: BranchWork[];
  channels: { channel: Channel; open: number }[];
  staff: StaffWork[];
}
