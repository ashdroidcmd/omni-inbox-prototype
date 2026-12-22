import { ActivityType, Channel, Role } from '@prisma/client';
import { DAY, DemoTenant, HOUR } from './types';

/**
 * A second customer of Omni-Inbox, here to show that businesses stay separate.
 * It also has a user called "ana", and Rico Valdez contacts both businesses
 * from the same WhatsApp number.
 */
export const polarnest: DemoTenant = {
  id: 'tenant-polarnest',
  name: 'PolarNest Aircon Services',
  slug: 'polarnest',
  branches: [
    { id: 'branch-quezon-city', name: 'Quezon City' },
    { id: 'branch-iloilo', name: 'Iloilo' },
  ],
  users: [
    {
      id: 'user-polarnest-ana',
      username: 'ana',
      firstName: 'Ana',
      lastName: 'Villar',
      role: Role.STAFF,
      branchId: 'branch-quezon-city',
      isAway: false,
    },
    {
      id: 'user-polarnest-leo',
      username: 'leo',
      firstName: 'Leo',
      lastName: 'Ramos',
      role: Role.STAFF,
      branchId: 'branch-iloilo',
      isAway: false,
    },
    {
      id: 'user-polarnest-victor',
      username: 'victor',
      firstName: 'Victor',
      lastName: 'Sy',
      role: Role.OWNER,
      branchId: null,
      isAway: false,
    },
  ],
  conversations: [
    {
      customerName: 'Rico Valdez',
      customerHandle: '+63 900 555 0101',
      channel: Channel.WHATSAPP,
      branchId: 'branch-quezon-city',
      messages: [
        {
          minutesAgo: 42,
          body: 'Hi, our split type aircon is leaking water. How much is cleaning for 1.5 HP?',
        },
      ],
    },
    {
      customerName: 'Dianne Flores',
      customerHandle: 'dianne.flores.demo',
      channel: Channel.MESSENGER,
      branchId: 'branch-quezon-city',
      ownerId: 'user-polarnest-ana',
      messages: [
        { minutesAgo: 2 * HOUR, body: 'Do you install window type units in condos?' },
        {
          minutesAgo: 105,
          from: 'user-polarnest-ana',
          body: 'Hi Dianne, yes we do. Could you check if your building needs a work permit?',
        },
      ],
      activities: [{ minutesAgo: 110, type: ActivityType.CLAIMED, userId: 'user-polarnest-ana' }],
    },
    {
      customerName: 'Oscar Lim',
      customerHandle: 'oscar.lim@example.com',
      channel: Channel.EMAIL,
      branchId: 'branch-iloilo',
      messages: [
        {
          minutesAgo: 3 * HOUR,
          body: 'Please quote quarterly maintenance for eight units in our office.',
        },
      ],
    },
    {
      customerName: 'Bea Navarro',
      customerHandle: '@bea.demo',
      channel: Channel.INSTAGRAM,
      branchId: 'branch-iloilo',
      ownerId: 'user-polarnest-leo',
      resolved: true,
      messages: [
        { minutesAgo: DAY, body: 'Are you open on Sunday?' },
        {
          minutesAgo: DAY - 15,
          from: 'user-polarnest-leo',
          body: 'Hi Bea, we are closed on Sundays. Saturday morning is still free.',
        },
      ],
      activities: [
        { minutesAgo: DAY - 10, type: ActivityType.CLAIMED, userId: 'user-polarnest-leo' },
        { minutesAgo: DAY - 20, type: ActivityType.RESOLVED, userId: 'user-polarnest-leo' },
      ],
    },
    {
      customerName: 'Carlo Reyes',
      customerHandle: 'carlo.reyes@example.com',
      channel: Channel.WEBSITE,
      branchId: null,
      messages: [
        {
          minutesAgo: 12,
          body: 'My aircon trips the breaker after ten minutes. Can someone visit this week?',
        },
      ],
    },
  ],
};
