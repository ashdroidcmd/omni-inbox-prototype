export const APP_NAME = 'Omni-Inbox';

/**
 * A safety net only: changes arrive live over the notifications stream (SSE).
 * Screens also check the server this often, in case the stream drops.
 */
export const REFRESH_MS = 30_000;

/** How many enquiries the inbox loads at a time. */
export const INBOX_PAGE_SIZE = 25;
