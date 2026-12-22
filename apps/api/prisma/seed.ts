import 'dotenv/config';
import { PrismaPg } from '@prisma/adapter-pg';
import { PrismaClient } from '@prisma/client';
import * as argon from 'argon2';
import { DEMO_TENANTS } from '../src/database/demo';
import { seedConversations, seedTenants } from '../src/database/seed';

async function main() {
  const password = process.env.DEMO_PASSWORD;
  if (!password) throw new Error('Set DEMO_PASSWORD in apps/api/.env before seeding.');

  const adapter = new PrismaPg({ connectionString: process.env.DATABASE_URL });
  const prisma = new PrismaClient({ adapter });

  await seedTenants(prisma, await argon.hash(password));
  for (const { id } of DEMO_TENANTS) await seedConversations(prisma, id);
  await prisma.$disconnect();
  console.log('Demo data is ready.');
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
