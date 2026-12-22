import { useParams } from 'react-router';
import { StatusMessage } from '@/components/StatusMessage';
import { cn } from '@/lib/utils';
import { ConversationList } from './components/ConversationList';
import { ConversationView } from './components/ConversationView';

/** List and conversation side by side; one at a time on small screens. */
export function InboxPage() {
  const { conversationId } = useParams();

  return (
    <div className="flex h-full">
      <section
        aria-label="Enquiries"
        className={cn('w-full shrink-0 lg:block lg:w-88 lg:border-r', conversationId && 'hidden')}
      >
        <ConversationList selectedId={conversationId} />
      </section>
      <section
        aria-label="Conversation"
        className={cn('min-w-0 flex-1 lg:block', !conversationId && 'hidden')}
      >
        {conversationId ? (
          <ConversationView key={conversationId} id={conversationId} />
        ) : (
          <StatusMessage
            title="Choose an enquiry"
            description="Customers who have waited longest are at the top of the list."
          />
        )}
      </section>
    </div>
  );
}
