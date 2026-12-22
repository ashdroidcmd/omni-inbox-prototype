import type { Branch, User } from '@/features/auth/types';
import { api } from '@/lib/api-client';
import type { ConversationDetail, ConversationSummary, InboxPage, InboxQuery } from './types';

const url = (id: string) => `/conversations/${id}`;

export const getConversations = () => api.get<ConversationSummary[]>('/conversations');

export function getInboxPage({ search, ...query }: InboxQuery, offset: number, limit: number) {
  const params = new URLSearchParams({ view: query.view, offset: String(offset), limit: String(limit) });
  if (query.channel) params.set('channel', query.channel);
  if (query.branch) params.set('branch', query.branch);
  if (search.trim()) params.set('search', search.trim());
  return api.get<InboxPage>(`/conversations/inbox?${params}`);
}
export const getConversation = (id: string) => api.get<ConversationDetail>(url(id));
export const getBranches = () => api.get<Branch[]>('/branches');
export const getStaff = () => api.get<User[]>('/users/staff');

export const claim = (id: string) => api.post(`${url(id)}/claim`);
export const takeOver = (id: string) => api.post(`${url(id)}/take-over`);
export const resolve = (id: string) => api.post(`${url(id)}/resolve`);
export const reply = (id: string, body: string) => api.post(`${url(id)}/reply`, { body });
export const addNote = (id: string, body: string) => api.post(`${url(id)}/notes`, { body });
export const assign = (id: string, userId: string) => api.post(`${url(id)}/assign`, { userId });
export const move = (id: string, branchId: string) => api.post(`${url(id)}/move`, { branchId });
