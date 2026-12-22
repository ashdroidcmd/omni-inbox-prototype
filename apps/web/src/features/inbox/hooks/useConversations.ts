import {
  keepPreviousData,
  useInfiniteQuery,
  useMutation,
  useQuery,
  useQueryClient,
} from '@tanstack/react-query';
import { toast } from 'sonner';
import { INBOX_PAGE_SIZE, REFRESH_MS } from '@/config/app';
import * as inboxApi from '../api';
import type { InboxQuery } from '../types';

export function useConversations() {
  return useQuery({
    queryKey: ['conversations'],
    queryFn: inboxApi.getConversations,
    refetchInterval: REFRESH_MS,
  });
}

/** The inbox, a page at a time. Starts under the 'conversations' key, so every refresh reaches it. */
export function useInboxPages(query: InboxQuery) {
  return useInfiniteQuery({
    queryKey: ['conversations', 'inbox', query],
    queryFn: ({ pageParam }) => inboxApi.getInboxPage(query, pageParam, INBOX_PAGE_SIZE),
    initialPageParam: 0,
    getNextPageParam: (lastPage) => lastPage.nextOffset ?? undefined,
    // Keep showing the old list while a new filter loads, instead of flashing "Loading".
    placeholderData: keepPreviousData,
    refetchInterval: REFRESH_MS,
  });
}

export function useConversation(id: string) {
  return useQuery({
    queryKey: ['conversations', id],
    queryFn: () => inboxApi.getConversation(id),
    refetchInterval: REFRESH_MS,
  });
}

export function useBranches() {
  return useQuery({ queryKey: ['branches'], queryFn: inboxApi.getBranches, staleTime: Infinity });
}

export function useStaff(enabled: boolean) {
  return useQuery({ queryKey: ['staff'], queryFn: inboxApi.getStaff, enabled });
}

/** Everything a person can do to one conversation. */
export function useConversationActions(id: string) {
  return {
    claim: useAction(() => inboxApi.claim(id), 'Claimed. Only you can reply now.'),
    takeOver: useAction(() => inboxApi.takeOver(id), "You've taken over this enquiry."),
    resolve: useAction(() => inboxApi.resolve(id), 'Marked as resolved.'),
    reply: useAction((body: string) => inboxApi.reply(id, body)),
    addNote: useAction((body: string) => inboxApi.addNote(id, body)),
    assign: useAction((userId: string) => inboxApi.assign(id, userId), 'Enquiry reassigned.'),
    move: useAction((branchId: string) => inboxApi.move(id, branchId), 'Sent to the branch.'),
  };
}

function useAction<Input = void>(
  mutationFn: (input: Input) => Promise<unknown>,
  successMessage?: string,
) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn,
    onSuccess: () => successMessage && toast.success(successMessage),
    onError: (error) => toast.error(error.message),
    // Refresh after a failure too: it usually means someone else acted first.
    onSettled: () => queryClient.invalidateQueries({ queryKey: ['conversations'] }),
  });
}
