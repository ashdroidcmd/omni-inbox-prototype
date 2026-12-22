import { Globe, Mail } from 'lucide-react';
import type { ComponentType } from 'react';
import { FaFacebookMessenger, FaInstagram, FaTelegram, FaViber, FaWhatsapp } from 'react-icons/fa6';

/** Where an enquiry came from. Keep the keys in step with the API's Channel enum. */
export type Channel =
  | 'EMAIL'
  | 'MESSENGER'
  | 'INSTAGRAM'
  | 'WHATSAPP'
  | 'VIBER'
  | 'TELEGRAM'
  | 'WEBSITE';

interface ChannelInfo {
  label: string;
  icon: ComponentType<{ className?: string }>;
  /** Tailwind classes for the icon tile. */
  color: string;
  handleLabel: string;
  handleExample: string;
}

export const CHANNELS: Record<Channel, ChannelInfo> = {
  MESSENGER: {
    label: 'Facebook Messenger',
    icon: FaFacebookMessenger,
    color: 'bg-blue-600 text-white',
    handleLabel: 'Facebook name',
    handleExample: 'juan.demo',
  },
  INSTAGRAM: {
    label: 'Instagram',
    icon: FaInstagram,
    color: 'bg-pink-600 text-white',
    handleLabel: 'Instagram handle',
    handleExample: '@juan.demo',
  },
  WHATSAPP: {
    label: 'WhatsApp',
    icon: FaWhatsapp,
    color: 'bg-green-600 text-white',
    handleLabel: 'Phone number',
    handleExample: '+63 900 555 0123',
  },
  VIBER: {
    label: 'Viber',
    icon: FaViber,
    color: 'bg-violet-600 text-white',
    handleLabel: 'Phone number',
    handleExample: '+63 900 555 0123',
  },
  TELEGRAM: {
    label: 'Telegram',
    icon: FaTelegram,
    color: 'bg-sky-500 text-white',
    handleLabel: 'Telegram username',
    handleExample: '@juandemo',
  },
  EMAIL: {
    label: 'Email',
    icon: Mail,
    color: 'bg-slate-600 text-white',
    handleLabel: 'Email address',
    handleExample: 'juan@example.com',
  },
  WEBSITE: {
    label: 'Website',
    icon: Globe,
    color: 'bg-amber-700 text-white',
    handleLabel: 'Email address',
    handleExample: 'juan@example.com',
  },
};

export const CHANNEL_KEYS = Object.keys(CHANNELS) as Channel[];
