import { useSearchParams } from 'react-router';
import { CHANNELS, type Channel } from '@/config/channels';
import { VIEWS, type View } from '../utils/filters';

/** Keeps the inbox filters in the URL, so the overview can link to a filtered list. */
export function useInboxFilters() {
  const [params, setParams] = useSearchParams();
  const view = params.get('view');
  const channel = params.get('channel');

  function setFilter(name: 'view' | 'channel' | 'branch', value: string | null) {
    setParams(
      (current) => {
        if (value) current.set(name, value);
        else current.delete(name);
        return current;
      },
      { replace: true },
    );
  }

  return {
    view: view && view in VIEWS ? (view as View) : 'open',
    channel: channel && channel in CHANNELS ? (channel as Channel) : null,
    branch: params.get('branch'),
    queryString: params.toString(),
    setFilter,
  };
}
