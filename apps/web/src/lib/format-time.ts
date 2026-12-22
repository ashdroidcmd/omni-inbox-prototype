const MINUTE = 60_000;
const HOUR = 60 * MINUTE;
const DAY = 24 * HOUR;

/** Short length of time since a date: "now", "14m", "2h 5m", "3d". */
export function formatElapsed(date: string) {
  const elapsed = Date.now() - new Date(date).getTime();
  if (elapsed < MINUTE) return 'now';
  if (elapsed < HOUR) return `${Math.floor(elapsed / MINUTE)}m`;
  if (elapsed < DAY) return formatMinutes(Math.floor(elapsed / MINUTE));
  return `${Math.floor(elapsed / DAY)}d`;
}

export function formatMinutes(minutes: number) {
  if (minutes < 60) return `${minutes}m`;
  const rest = minutes % 60;
  return rest ? `${Math.floor(minutes / 60)}h ${rest}m` : `${minutes / 60}h`;
}

const dateTime = new Intl.DateTimeFormat('en', {
  month: 'short',
  day: 'numeric',
  hour: 'numeric',
  minute: '2-digit',
});

export const formatDateTime = (date: string) => dateTime.format(new Date(date));
