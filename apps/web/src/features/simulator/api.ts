import type { Channel } from '@/config/channels';
import { api } from '@/lib/api-client';

export interface CustomerMessage {
  channel: Channel;
  customerName: string;
  customerHandle: string;
  /** Leave out to send the message to Unsorted. */
  branchId?: string;
  body: string;
}

export const sendCustomerMessage = (message: CustomerMessage) =>
  api.post<{ conversationId: string }>('/simulator/messages', message);

export const resetDemo = () => api.post<void>('/simulator/reset');
