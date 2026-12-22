import type { Channel } from '@/config/channels';

/** Wording for the mock "connect" flow of each channel. */
export const CHANNEL_SETUP: Record<
  Channel,
  {
    provider: string;
    description: string;
    connectHint: string;
    accountLabel: string;
    accountExample: string;
  }
> = {
  WHATSAPP: {
    provider: 'WhatsApp Business',
    description: 'Business phone numbers. One number per branch routes messages automatically.',
    connectHint: 'Needs a WhatsApp Business account and a verified number.',
    accountLabel: 'Phone number',
    accountExample: '+63 917 555 0199',
  },
  VIBER: {
    provider: 'Viber',
    description: 'Viber Business chats. Give each branch its own chat to route automatically.',
    connectHint: 'Needs a Viber Business account or bot token.',
    accountLabel: 'Business chat name or number',
    accountExample: '+63 917 555 0199',
  },
  TELEGRAM: {
    provider: 'Telegram',
    description: 'Telegram bots. Customers message the bot and replies come from it.',
    connectHint: 'Create a bot with @BotFather, then paste its token here.',
    accountLabel: 'Bot username',
    accountExample: '@torquebay_cebu_bot',
  },
  MESSENGER: {
    provider: 'Facebook',
    description: 'Facebook Pages. Messages to the page arrive as Messenger enquiries.',
    connectHint: 'You must be an admin of the Facebook Page.',
    accountLabel: 'Page name',
    accountExample: 'TorqueBay Cebu',
  },
  INSTAGRAM: {
    provider: 'Instagram',
    description: 'Instagram professional accounts. Direct messages arrive as enquiries.',
    connectHint: 'The account must be a business account linked to a Facebook Page.',
    accountLabel: 'Instagram handle',
    accountExample: '@torquebay.cebu',
  },
  EMAIL: {
    provider: 'your mail provider',
    description: 'Shared inboxes, such as one address for each branch.',
    connectHint: 'Works with Google Workspace, Microsoft 365 or forwarding.',
    accountLabel: 'Email address',
    accountExample: 'cebu@example.com',
  },
  WEBSITE: {
    provider: 'the website plugin',
    description: 'The contact form or chat on your website.',
    connectHint: 'Add a short snippet to your site. Customers can choose their branch.',
    accountLabel: 'Form or site name',
    accountExample: 'Booking form',
  },
};
