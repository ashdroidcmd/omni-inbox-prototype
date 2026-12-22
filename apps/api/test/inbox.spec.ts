import 'dotenv/config';
import { INestApplication } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import request from 'supertest';
import TestAgent from 'supertest/lib/agent';
import { AppModule } from '../src/app.module';
import { setupApp } from '../src/app.setup';
import { PrismaService } from '../src/common/prisma/prisma.service';
import { DEMO_TENANTS } from '../src/database/demo';
import { seedConversations } from '../src/database/seed';

/** Runs against the database in DATABASE_URL and resets its demo conversations. */
describe('Inbox', () => {
  let app: INestApplication;
  let prisma: PrismaService;
  let ana: TestAgent;
  let ben: TestAgent;
  let carla: TestAgent;
  let elena: TestAgent;
  let polarnestAna: TestAgent;
  let victor: TestAgent;

  async function signIn(username: string, workspace = 'torquebay') {
    const agent = request.agent(app.getHttpServer());
    await agent
      .post('/api/auth/sign-in')

      .send({ workspace, username, password: process.env.DEMO_PASSWORD })
      .expect(200);
    return agent;
  }

  async function idOf(customerName: string, tenantId = 'tenant-torquebay') {
    return (await prisma.conversation.findFirstOrThrow({ where: { customerName, tenantId } })).id;
  }

  const customerSends = (agent: TestAgent, message: object) =>
    agent.post('/api/simulator/messages').send(message).expect(201);

  beforeAll(async () => {
    const module = await Test.createTestingModule({ imports: [AppModule] }).compile();
    app = module.createNestApplication();
    setupApp(app);
    await app.init();
    prisma = app.get(PrismaService);
    [ana, ben, carla, elena] = await Promise.all(
      ['ana', 'ben', 'carla', 'elena'].map((username) => signIn(username)),
    );
    polarnestAna = await signIn('ana', 'polarnest');
    victor = await signIn('victor', 'polarnest');
  });

  async function resetAll() {
    for (const { id } of DEMO_TENANTS) await seedConversations(prisma, id);
  }

  beforeEach(resetAll);
  afterAll(async () => {
    await resetAll();
    await app.close();
  });

  describe('signing in', () => {
    it('gives the same message for a wrong password, username or workspace', async () => {
      const http = request(app.getHttpServer());
      const correct = {
        workspace: 'torquebay',
        username: 'ben',
        password: process.env.DEMO_PASSWORD,
      };
      const attempts = [
        { ...correct, password: 'wrong' },
        { ...correct, username: 'nobody' },
        { ...correct, workspace: 'nowhere' },
        { ...correct, workspace: 'polarnest' }, // Ben works for TorqueBay.
      ];
      for (const attempt of attempts) {
        const response = await http.post('/api/auth/sign-in').send(attempt).expect(401);
        expect(response.body.message).toBe('The workspace, username or password is wrong.');
      }
    });

    it('never returns the password hash and blocks signed-out requests', async () => {
      const me = await ana.get('/api/auth/me').expect(200);
      expect(me.body).not.toHaveProperty('hashedPassword');
      await request(app.getHttpServer()).get('/api/conversations').expect(401);
    });
  });

  it('Scenario 1: a message without a branch goes to Unsorted and can be sent to a branch', async () => {
    const { body } = await customerSends(ana, {
      channel: 'WHATSAPP',
      customerName: 'Test Customer',
      customerHandle: '+63 900 555 0199',
      body: 'Do you fix radiators?',
    });
    const url = `/api/conversations/${body.conversationId}`;

    const unsorted = await ana.get(url).expect(200);
    expect(unsorted.body).toMatchObject({ channel: 'WHATSAPP', branch: null, status: 'NEW' });

    await ana.post(`${url}/move`).send({ branchId: 'branch-cebu' }).expect(204);
    await ana.get(url).expect(404);
    const moved = await carla.get(url).expect(200);
    expect(moved.body.branch.name).toBe('Cebu');
  });

  it('Scenario 2: when two staff claim at the same moment, only one succeeds', async () => {
    const id = await idOf('Trisha Gomez');

    for (let round = 0; round < 10; round += 1) {
      await prisma.conversation.update({ where: { id }, data: { ownerId: null, status: 'NEW' } });
      const results = await Promise.all([
        ana.post(`/api/conversations/${id}/claim`),
        ben.post(`/api/conversations/${id}/claim`),
      ]);
      expect(results.map(({ status }) => status).sort()).toEqual([200, 409]);

      const [winner, loser] = results[0].status === 200 ? [ana, ben] : [ben, ana];
      await loser.post(`/api/conversations/${id}/reply`).send({ body: 'Me too' }).expect(409);
      await winner.post(`/api/conversations/${id}/reply`).send({ body: 'Hello' }).expect(200);
    }
  });

  it('Scenario 3: an enquiry becomes overdue after one hour, in the inbox and the overview', async () => {
    const id = await idOf('Trisha Gomez');
    const overdueInMakati = async () => {
      const { body } = await elena.get('/api/overview').expect(200);
      return body.branches.find(({ name }: { name: string }) => name === 'Makati').overdue;
    };
    const before = await overdueInMakati();
    expect((await ana.get(`/api/conversations/${id}`)).body.isOverdue).toBe(false);

    await prisma.conversation.update({
      where: { id },
      data: { waitingSince: new Date(Date.now() - 61 * 60_000) },
    });

    expect((await ana.get(`/api/conversations/${id}`)).body.isOverdue).toBe(true);
    expect(await overdueInMakati()).toBe(before + 1);
  });

  it('Scenario 4: a teammate takes over from someone who is away, with the full history', async () => {
    const url = `/api/conversations/${await idOf('Paolo Mendoza')}`;
    await ben.post(`${url}/take-over`).expect(409);

    await ana.patch('/api/users/me/away').send({ isAway: true }).expect(200);
    expect((await ben.get(url)).body.needsCover).toBe(true);

    const taken = await ben.post(`${url}/take-over`).expect(200);
    expect(taken.body.owner.name).toBe('Ben Cruz');
    expect(taken.body.messages).toHaveLength(3);
    expect(taken.body.activities.map(({ type }: { type: string }) => type)).toContain('NOTE');

    await ben.post(`${url}/reply`).send({ body: 'Hi Paolo, Ben here.' }).expect(200);
    await ana.post(`${url}/reply`).send({ body: 'Still me!' }).expect(409);
  });

  it('Scenario 5: a new message reopens a resolved enquiry and keeps its history', async () => {
    const url = `/api/conversations/${await idOf('Henry Tan')}`;
    await customerSends(ben, {
      channel: 'WEBSITE',
      customerName: 'Henry Tan',
      customerHandle: 'henry.tan@example.com',
      body: 'Can I move my booking to Tuesday?',
    });

    const { body } = await ben.get(url).expect(200);
    expect(body).toMatchObject({ status: 'ASSIGNED', owner: { name: 'Ben Cruz' } });
    expect(body.messages).toHaveLength(5);
    expect(body.activities[0].type).toBe('REOPENED');
  });

  it('keeps branches separate, in the inbox and the overview', async () => {
    await carla.get(`/api/conversations/${await idOf('Rico Valdez')}`).expect(404);
    await elena.get(`/api/conversations/${await idOf('Rico Valdez')}`).expect(200);

    const names = (rows: { name: string }[]) => rows.map(({ name }) => name).sort();
    const { body: staffView } = await ana.get('/api/overview').expect(200);
    expect(names(staffView.branches)).toEqual(['Makati', 'Unsorted']);
    expect(names(staffView.staff)).toEqual(['Ana Reyes', 'Ben Cruz']);
    const { body: ownerView } = await elena.get('/api/overview').expect(200);
    expect(staffView.totals.open).toBeLessThan(ownerView.totals.open);
  });

  it('lets only the owner reassign, and moves the enquiry to the new branch', async () => {
    const url = `/api/conversations/${await idOf('Rico Valdez')}/assign`;
    await ana.post(url).send({ userId: 'user-ben' }).expect(403);
    await elena.post(url).send({ userId: 'user-marco' }).expect(409); // Marco is away.
    const { body } = await elena.post(url).send({ userId: 'user-carla' }).expect(200);
    expect(body).toMatchObject({ owner: { name: 'Carla Lim' }, branch: { name: 'Cebu' } });
  });

  describe('keeping businesses separate', () => {
    it('signs the same username in to the right business', async () => {
      const torquebay = await ana.get('/api/auth/me').expect(200);
      const polarnest = await polarnestAna.get('/api/auth/me').expect(200);
      expect(torquebay.body.tenant.name).toBe('TorqueBay Auto Repair');
      expect(polarnest.body.tenant.name).toBe('PolarNest Aircon Services');
    });

    it('lists only its own conversations, branches, staff and totals', async () => {
      const [conversations, branches, staff, overview] = await Promise.all(
        ['conversations', 'branches', 'users/staff', 'overview'].map(async (path) => {
          return (await victor.get(`/api/${path}`).expect(200)).body;
        }),
      );
      const names = (items: { name: string }[]) => items.map(({ name }) => name);

      expect(conversations).toHaveLength(5);
      expect(names(branches)).toEqual(['Iloilo', 'Quezon City']);
      expect(staff).toHaveLength(2);
      expect(names(overview.branches)).toEqual(['Iloilo', 'Quezon City', 'Unsorted']);
      expect(names(overview.staff).sort()).toEqual(['Ana Villar', 'Leo Ramos']);
      expect(overview.totals.open).toBe(4);
    });

    it("refuses every action on another business's enquiry, even with its real id", async () => {
      const unsortedId = await idOf('Bong Salazar');
      const url = `/api/conversations/${unsortedId}`;

      await polarnestAna.get(url).expect(404);
      await victor.get(url).expect(404);
      await polarnestAna.post(`${url}/claim`).expect(404);
      await polarnestAna.post(`${url}/reply`).send({ body: 'Hi' }).expect(404);
      await polarnestAna.post(`${url}/take-over`).expect(404);
      await polarnestAna.post(`${url}/resolve`).expect(404);
      await polarnestAna.post(`${url}/notes`).send({ body: 'Hi' }).expect(404);
      await polarnestAna.post(`${url}/move`).send({ branchId: 'branch-iloilo' }).expect(404);
      await victor.post(`${url}/assign`).send({ userId: 'user-polarnest-leo' }).expect(404);

      const { body } = await ana.get(url).expect(200);
      expect(body).toMatchObject({ owner: null, branch: null, status: 'NEW', activities: [] });
      expect(body.messages).toHaveLength(1);
    });

    it("refuses another business's staff and branches", async () => {
      const url = `/api/conversations/${await idOf('Oscar Lim', 'tenant-polarnest')}`;
      await victor.post(`${url}/assign`).send({ userId: 'user-ana' }).expect(400);
      await victor.post(`${url}/move`).send({ branchId: 'branch-cebu' }).expect(400);
      await victor
        .post('/api/simulator/messages')
        .send({
          channel: 'EMAIL',
          customerName: 'Test',
          customerHandle: 'test@example.com',
          branchId: 'branch-cebu',
          body: 'Hello',
        })
        .expect(400);
    });

    it('is also enforced by the database if the code ever misses a check', async () => {
      const id = await idOf('Oscar Lim', 'tenant-polarnest');
      await expect(
        prisma.conversation.update({ where: { id }, data: { ownerId: 'user-ana' } }),
      ).rejects.toThrow();
    });

    it('keeps a separate thread when one customer contacts two businesses', async () => {
      await customerSends(polarnestAna, {
        channel: 'WHATSAPP',
        customerName: 'Rico Valdez',
        customerHandle: '+63 900 555 0101',
        body: 'It is a 2 HP unit, sorry.',
      });

      const torquebay = await ana.get(`/api/conversations/${await idOf('Rico Valdez')}`);
      const polarnest = await polarnestAna.get(
        `/api/conversations/${await idOf('Rico Valdez', 'tenant-polarnest')}`,
      );
      expect(torquebay.body.messages).toHaveLength(2);
      expect(polarnest.body.messages).toHaveLength(2);
    });

    it('resets only its own demo data', async () => {
      const id = await idOf('Trisha Gomez');
      await ana.post(`/api/conversations/${id}/claim`).expect(200);
      await polarnestAna.post('/api/simulator/reset').expect(204);
      const { body } = await ana.get(`/api/conversations/${id}`).expect(200);
      expect(body.owner.name).toBe('Ana Reyes');
    });
  });
});
