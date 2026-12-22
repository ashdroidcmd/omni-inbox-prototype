import { ActivityType, Channel, Role } from '@prisma/client';
import { DAY, DemoTenant, HOUR } from './types';

export const torquebay: DemoTenant = {
  id: 'tenant-torquebay',
  name: 'TorqueBay Auto Repair',
  slug: 'torquebay',
  branches: [
    { id: 'branch-makati', name: 'Makati' },
    { id: 'branch-cebu', name: 'Cebu' },
    { id: 'branch-davao', name: 'Davao' },
  ],
  users: [
    {
      id: 'user-ana',
      username: 'ana',
      firstName: 'Ana',
      lastName: 'Reyes',
      role: Role.STAFF,
      branchId: 'branch-makati',
      isAway: false,
    },
    {
      id: 'user-ben',
      username: 'ben',
      firstName: 'Ben',
      lastName: 'Cruz',
      role: Role.STAFF,
      branchId: 'branch-makati',
      isAway: false,
    },
    {
      id: 'user-carla',
      username: 'carla',
      firstName: 'Carla',
      lastName: 'Lim',
      role: Role.STAFF,
      branchId: 'branch-cebu',
      isAway: false,
    },
    {
      id: 'user-marco',
      username: 'marco',
      firstName: 'Marco',
      lastName: 'Uy',
      role: Role.STAFF,
      branchId: 'branch-cebu',
      isAway: true,
    },
    {
      id: 'user-dino',
      username: 'dino',
      firstName: 'Dino',
      lastName: 'Santos',
      role: Role.STAFF,
      branchId: 'branch-davao',
      isAway: false,
    },
    {
      id: 'user-elena',
      username: 'elena',
      firstName: 'Elena',
      lastName: 'Navarro',
      role: Role.OWNER,
      branchId: null,
      isAway: false,
    },
  ],
  conversations: [
    // Makati
    {
      customerName: 'Rico Valdez',
      customerHandle: '+63 900 555 0101',
      channel: Channel.WHATSAPP,
      branchId: 'branch-makati',
      messages: [
        {
          minutesAgo: 96,
          body: 'Good day! My Vios is making a grinding noise when I brake. Can you check it today?',
        },
        { minutesAgo: 88, body: 'It is getting louder. Is it still safe to drive?' },
      ],
    },
    {
      customerName: 'Trisha Gomez',
      customerHandle: 'trisha.gomez.demo',
      channel: Channel.MESSENGER,
      branchId: 'branch-makati',
      messages: [
        {
          minutesAgo: 14,
          body: 'Hi, how much is a change oil for a 2019 Honda City? Fully synthetic please.',
        },
      ],
    },
    {
      customerName: 'Paolo Mendoza',
      customerHandle: 'paolo.mendoza@example.com',
      channel: Channel.EMAIL,
      branchId: 'branch-makati',
      ownerId: 'user-ana',
      messages: [
        {
          minutesAgo: 5 * HOUR,
          body: 'Hello, I need a quotation for replacing the timing belt on my 2015 Mitsubishi Montero. Thank you.',
        },
        {
          minutesAgo: 4.6 * HOUR,
          from: 'user-ana',
          body: 'Hi Paolo, thanks for writing in. Could you send your mileage and the engine variant so I can quote the correct kit?',
        },
        {
          minutesAgo: 25,
          body: 'It is the 2.5 diesel, currently at 98,000 km. I would like to bring it in this week.',
        },
      ],
      activities: [
        { minutesAgo: 4.7 * HOUR, type: ActivityType.CLAIMED, userId: 'user-ana' },
        {
          minutesAgo: 4.5 * HOUR,
          type: ActivityType.NOTE,
          userId: 'user-ana',
          detail:
            'Check the parts supplier for a 2.5 diesel timing kit before quoting. Customer wants it done this week.',
        },
      ],
    },
    {
      customerName: 'Jessa Ramos',
      customerHandle: '@jessa.drives.demo',
      channel: Channel.INSTAGRAM,
      branchId: 'branch-makati',
      ownerId: 'user-ben',
      messages: [
        {
          minutesAgo: 3 * HOUR,
          body: 'Saw your post about aircon cleaning! Do you take walk-ins on Saturday?',
        },
        {
          minutesAgo: 2.8 * HOUR,
          from: 'user-ben',
          body: 'Hi Jessa! Yes, walk-ins are fine on Saturday. Mornings are quieter. What car is it for?',
        },
      ],
      activities: [{ minutesAgo: 2.9 * HOUR, type: ActivityType.CLAIMED, userId: 'user-ben' }],
    },
    {
      customerName: 'Henry Tan',
      customerHandle: 'henry.tan@example.com',
      channel: Channel.WEBSITE,
      branchId: 'branch-makati',
      ownerId: 'user-ben',
      resolved: true,
      messages: [
        {
          minutesAgo: 2 * DAY,
          body: 'I would like to book a 40,000 km PMS for a Toyota Fortuner.',
        },
        {
          minutesAgo: 2 * DAY - 22,
          from: 'user-ben',
          body: 'Hi Henry, we have a slot on Monday at 9 AM. Shall I reserve it?',
        },
        { minutesAgo: 2 * DAY - 60, body: 'Yes please, Monday 9 AM works.' },
        { minutesAgo: 2 * DAY - 70, from: 'user-ben', body: 'Booked. See you Monday at 9 AM.' },
      ],
      activities: [
        { minutesAgo: 2 * DAY - 10, type: ActivityType.CLAIMED, userId: 'user-ben' },
        { minutesAgo: 2 * DAY - 75, type: ActivityType.RESOLVED, userId: 'user-ben' },
      ],
    },
    // Cebu
    {
      customerName: 'Liza Fernandez',
      customerHandle: 'liza.fernandez.demo',
      channel: Channel.MESSENGER,
      branchId: 'branch-cebu',
      ownerId: 'user-marco',
      messages: [
        {
          minutesAgo: 7 * HOUR,
          body: 'My car will not start this morning. It just clicks. Can someone help?',
        },
        {
          minutesAgo: 6.8 * HOUR,
          from: 'user-marco',
          body: 'Hi Liza, that sounds like the battery or starter. Is the dashboard light dim when you turn the key?',
        },
        { minutesAgo: 130, body: 'Yes it is very dim. Can you send someone with a battery?' },
      ],
      activities: [
        { minutesAgo: 6.9 * HOUR, type: ActivityType.CLAIMED, userId: 'user-marco' },
        {
          minutesAgo: 6.7 * HOUR,
          type: ActivityType.NOTE,
          userId: 'user-marco',
          detail:
            'Likely the battery. Toyota Wigo 2018. She is at home, so offer home service if the dash light is dim.',
        },
      ],
    },
    {
      customerName: 'Noel Garcia',
      customerHandle: '+63 900 555 0102',
      channel: Channel.WHATSAPP,
      branchId: 'branch-cebu',
      ownerId: 'user-carla',
      messages: [
        { minutesAgo: 90, body: 'Is my Ford Ranger ready for pick up?' },
        {
          minutesAgo: 72,
          from: 'user-carla',
          body: 'Hi Noel, the mechanic is doing the final test drive. I will message you by 4 PM.',
        },
      ],
      activities: [{ minutesAgo: 80, type: ActivityType.CLAIMED, userId: 'user-carla' }],
    },
    {
      customerName: 'Grace Yap',
      customerHandle: 'grace.yap@example.com',
      channel: Channel.WEBSITE,
      branchId: 'branch-cebu',
      messages: [
        {
          minutesAgo: 34,
          body: 'Requesting an estimate for repainting the rear bumper of a Mazda 2. There is a scratch about 20 cm long.',
        },
      ],
    },
    {
      customerName: 'Arnel Bautista',
      customerHandle: 'arnel.bautista@example.com',
      channel: Channel.EMAIL,
      branchId: 'branch-cebu',
      ownerId: 'user-marco',
      resolved: true,
      messages: [
        {
          minutesAgo: 3 * DAY,
          body: 'Do you service Isuzu D-Max units? I need the clutch checked.',
        },
        {
          minutesAgo: 3 * DAY - 48,
          from: 'user-marco',
          body: 'Hi Arnel, yes we do. Bring it any weekday before 3 PM and we can check it the same day.',
        },
      ],
      activities: [
        { minutesAgo: 3 * DAY - 40, type: ActivityType.CLAIMED, userId: 'user-marco' },
        { minutesAgo: 3 * DAY - 50, type: ActivityType.RESOLVED, userId: 'user-marco' },
      ],
    },
    // Davao
    {
      customerName: 'Karen Dela Cruz',
      customerHandle: '@karen.dc.demo',
      channel: Channel.INSTAGRAM,
      branchId: 'branch-davao',
      messages: [
        { minutesAgo: 4 * HOUR, body: 'Hello! My check engine light is on. How much is a scan?' },
      ],
    },
    {
      customerName: 'Jun Aquino',
      customerHandle: '+63 900 555 0103',
      channel: Channel.WHATSAPP,
      branchId: 'branch-davao',
      ownerId: 'user-dino',
      messages: [
        { minutesAgo: 110, body: 'Do you have 185/65 R15 tyres in stock?' },
        {
          minutesAgo: 95,
          from: 'user-dino',
          body: 'Hi Jun, yes, we have two brands in that size. Do you need all four?',
        },
        { minutesAgo: 8, body: 'All four please. Is wheel alignment included?' },
      ],
      activities: [{ minutesAgo: 100, type: ActivityType.CLAIMED, userId: 'user-dino' }],
    },
    {
      customerName: 'Mila Torres',
      customerHandle: 'mila.torres.demo',
      channel: Channel.MESSENGER,
      branchId: 'branch-davao',
      ownerId: 'user-dino',
      resolved: true,
      messages: [
        { minutesAgo: DAY, body: 'What time do you close today?' },
        { minutesAgo: DAY - 9, from: 'user-dino', body: 'Hi Mila, we are open until 6 PM.' },
      ],
      activities: [
        { minutesAgo: DAY - 5, type: ActivityType.CLAIMED, userId: 'user-dino' },
        { minutesAgo: DAY - 12, type: ActivityType.RESOLVED, userId: 'user-dino' },
      ],
    },
    // Unsorted: arrived without a branch
    {
      customerName: 'Bong Salazar',
      customerHandle: 'bong.salazar.demo',
      channel: Channel.MESSENGER,
      branchId: null,
      messages: [
        {
          minutesAgo: 75,
          body: 'Overheating po yung Innova ko. Which branch is nearest to Mandaue?',
        },
      ],
    },
    {
      customerName: 'Sofia Lao',
      customerHandle: 'sofia.lao@example.com',
      channel: Channel.EMAIL,
      branchId: null,
      messages: [
        {
          minutesAgo: 20,
          body: 'We have a fleet of six delivery vans. Do you offer maintenance packages for companies?',
        },
      ],
    },
  ],
};
