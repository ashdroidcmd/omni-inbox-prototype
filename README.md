# Omni-Inbox

A shared inbox for businesses with several branches. Customer enquiries from Facebook Messenger, Instagram, WhatsApp, Viber, Telegram, email and the website arrive in one place, and **each enquiry has one owner. Only that person can reply.**

![The inbox: one conversation, its owner, and the team's internal notes](docs/screenshots/03-inbox-conversation.png)

- [Solution summary](docs/SOLUTION_SUMMARY.md)
- [Test scenarios, checks and known limitations](docs/TEST_SCENARIOS.md)
- [How I used AI](docs/AI_USAGE.md)
- [Improvements and next steps](docs/IMPROVEMENTS.md)
- [Setup guide (PDF): steps and environment variables](docs/Omni-Inbox-Setup-Guide.pdf)

## About

The brief describes a growing business where staff switch between apps, two people sometimes answer the same customer, others go unanswered, handovers lose context, and the owner can't see what's happening across branches.

Most of that comes from one gap: **nobody can see who is responsible for an enquiry.** Omni-Inbox is built on one rule to close it. Staff claim an enquiry, then only they can reply. When they're away, a teammate takes over with the full history and notes.

It is multi-tenant: many businesses can share one deployment, and each sees only its own data. The demo has two fictional businesses, TorqueBay Auto Repair and PolarNest Aircon Services. **The channels are simulated, so no real messages are sent.**

## Features

| | |
| --- | --- |
| **One inbox, seven channels.** Every enquiry is labelled with where it came from. Longest-waiting customers come first. Filters for channel, branch and status, server-side search and paging. | **One owner per enquiry.** Teammates see who is handling it and can't reply. Two claims at the same moment can't both win. |
| ![Inbox](docs/screenshots/03-inbox-conversation.png) | ![Locked for a teammate](docs/screenshots/04-inbox-locked.png) |
| **Live updates and notifications (mockup).** New messages, assignments and takeovers arrive over a server-sent event stream, with a bell, unread count and toasts. Screens refresh the moment something changes. | **Overview for the owner.** Overdue, unclaimed and needs-cover counts by branch and channel, and who is handling what. Every number opens those enquiries. |
| ![Notifications](docs/screenshots/05-notifications.png) | ![Owner overview](docs/screenshots/02-overview.png) |
| **Staff see their own branch.** The same overview, limited to their branch and Unsorted. | **Roles and users.** Owners add staff or other owners, pick their branch, and can turn an account off. Staff get Overview, Inbox and Simulator only. |
| ![Staff overview](docs/screenshots/10-overview-staff.png) | ![Users](docs/screenshots/07-users.png) |
| **Profiles.** Everyone can edit their name, job title, email, phone and photo. Photo and title appear next to their replies. | **Connections (mockup).** Link each channel's accounts and choose which branch receives their messages. Nothing connects for real. |
| ![Profile](docs/screenshots/09-profile.png) | ![Connections](docs/screenshots/08-connections.png) |
| **Simulator.** Send a message as a customer on any channel, to a branch or to Unsorted. Reset the demo data. | **Dark mode and a collapsible sidebar.** Both are remembered. |
| ![Simulator](docs/screenshots/06-simulator.png) | ![Dark mode with the sidebar collapsed](docs/screenshots/12-inbox-dark-collapsed.png) |
| **Phone-sized screens.** Bottom navigation and one panel at a time. | **Sign-in with demo accounts.** One click fills the form. |
| ![Mobile](docs/screenshots/13-mobile.png) | ![Sign-in](docs/screenshots/01-sign-in.png) |

## Run it locally

You need **Node 22 or later**, **pnpm 10** and **PostgreSQL** (tested with version 18).

1. Get the code and install the packages:
   ```
   git clone https://github.com/ashdroidcmd/omni-inbox-prototype.git
   cd omni-inbox-prototype
   pnpm install
   ```
2. Copy `apps/api/.env.example` to `apps/api/.env`. Then:
   - put your PostgreSQL user and password in `DATABASE_URL`
   - change `JWT_SECRET` to any long random text
3. Create the database, tables and demo data. The database is created if it doesn't exist:
   ```
   pnpm db:setup
   ```
4. Start both apps:
   ```
   pnpm dev
   ```
5. Open http://localhost:9010 and pick a demo account. The API runs on port 3000.

If you change the API's `PORT`, copy `apps/web/.env.example` to `apps/web/.env` and set `API_URL` to match.

## Demo accounts

Sign in with a workspace, a username and the password `demo1234`. The sign-in page has buttons that fill these in.

| Workspace | Username | Name | Role | Branch |
| --- | --- | --- | --- | --- |
| `torquebay` | `ana` | Ana Reyes | Staff | Makati |
| `torquebay` | `ben` | Ben Cruz | Staff | Makati |
| `torquebay` | `carla` | Carla Lim | Staff | Cebu |
| `torquebay` | `marco` | Marco Uy | Staff (starts away) | Cebu |
| `torquebay` | `dino` | Dino Santos | Staff | Davao |
| `torquebay` | `elena` | Elena Navarro | Owner | All |
| `polarnest` | `ana` | Ana Villar | Staff | Quezon City |
| `polarnest` | `leo` | Leo Ramos | Staff | Iloilo |
| `polarnest` | `victor` | Victor Sy | Owner | All |

To use two accounts at once, open the second in a private window or another browser.

## Five-minute demo

Reset the demo data on the Simulator page first, so the waiting times are fresh. Use two browser windows: Ana in one, Ben in the other.

1. As Ana, open **Simulator** and send a WhatsApp message to Makati as a new customer. Ben's bell lights up at once.
2. Ana claims it. Ben's screen shows "Ana Reyes is handling this" straight away.
3. Ana replies and adds an internal note, then turns on **I'm away**.
4. Ben sees "Needs cover", reads the history and note, and takes over. Ana gets a notification.
5. Sign in as Elena. On **Overview**, select a number to open those enquiries. On **Users**, add a staff member. On **Connections**, route an account to a branch.
6. Open **Profile** as anyone, add a job title and a photo, and reply: both appear next to the reply.
7. Sign in to `polarnest` as `ana`. Same username, even the same customer name (Rico Valdez), but completely separate data.

## Testing

| Command | What it runs | Data it touches |
| --- | --- | --- |
| `pnpm test` | 16 API tests (Jest), including the five scenarios | **Resets the demo conversations** in the database in `apps/api/.env` |
| `pnpm test:e2e` | 67 browser tests (Playwright): every screen, roles, live updates, paging, edge cases, layout at four screen widths | Its own database, `<your database>-e2e`, created and seeded on every run. Your data is never touched |
| `pnpm --filter @omni-inbox/web test:e2e:chrome` | The same browser tests in your installed Google Chrome, with the window visible | As above |
| `pnpm --filter @omni-inbox/web screenshots` | Takes the screenshots in this README from the demo data | As above |
| `psql -d <database> -f apps/api/test/db-checks.sql` | 11 database checks: password hashing, roles, the one-owner rule, separation between businesses, photos | Reads only |

The browser tests start their own API (port 3100) and web server (port 9100), so they can run while `pnpm dev` is running. The first run downloads Playwright's Chromium: `pnpm --filter @omni-inbox/web exec playwright install chromium`.

Results are in [docs/TEST_SCENARIOS.md](docs/TEST_SCENARIOS.md).

## Tech stack

| Layer | Technology |
| --- | --- |
| Language | TypeScript throughout |
| Frontend | React 19, Vite 8, React Router 7, TanStack Query 5 |
| UI | Tailwind CSS 4, shadcn-style components on Radix UI, Lucide and React Icons, Sonner for toasts |
| Backend | NestJS 11 (Express), class-validator, rxjs |
| Database | PostgreSQL (tested with 18), Prisma 6 |
| Auth | JWT in an httpOnly cookie, argon2id password hashes, rate-limited sign-in (`@nestjs/throttler`) |
| Live updates | Server-sent events (`EventSource` in the browser) |
| Testing | Jest (API), Playwright (browser, Chromium and Chrome), SQL checks with psql |
| Tooling | pnpm workspaces (monorepo), Node 22+ |

## Architecture

Omni-Inbox is a **modular monolith**. One NestJS server holds the whole backend, split into feature modules. React runs as a single-page app in the browser. In production the same server also serves the built web app, so there is one process and one port. It is a **multi-tenant SaaS** design: all businesses share one database and one schema, and every record carries a `tenantId`.

```mermaid
flowchart LR
    subgraph Browser
        SPA["React single-page app<br/>TanStack Query cache"]
    end
    subgraph Server["NestJS server (one process)"]
        direction TB
        G["Guards<br/>sign-in, role, rate limit"]
        M["Feature modules<br/>auth · users · branches · conversations<br/>overview · notifications · simulator"]
        S["Static files<br/>built web app"]
        G --> M
    end
    DB[("PostgreSQL<br/>shared schema,<br/>tenantId on every row")]
    SPA -- "REST /api (JSON, cookie)" --> G
    M -- "server-sent events<br/>/api/notifications/stream" --> SPA
    M -- Prisma --> DB
    S -.-> SPA
```

- **Feature-based folders on both sides.** Each feature, such as conversations, has its own folder in the API and in the web app, so one change usually stays in one place.
- **Layers inside each API module.** A controller takes the HTTP request and checks the input (DTOs), a service holds the rules, and Prisma talks to the database. Guards check sign-in and role before any controller runs.
- **REST for actions, server-sent events for changes.** When something changes, the server sends a small event only to the people who can see that branch. Their browsers fetch the fresh data again through REST. A 30-second refresh is a safety net.
- **Rules live on the server.** The browser hides buttons a person can't use, but the API is what refuses them. For example, a claim is a single conditional database update, so two people can't both own an enquiry.
- **Channels are behind a simulator.** Every incoming message goes through one method, `receiveMessage` in the simulator module. It files the message to the right thread and branch, then notifies the branch. A real channel's webhook could call the same method, so connecting the channels would not change the inbox.

In development, Vite serves the web app on port 9010 and forwards `/api` to the API on port 3000.

## How businesses are kept separate

A business is a **tenant** in the code and a **workspace** on screen. All tenants share one database, and every record carries a `tenantId`.

1. **Sign-in:** the workspace, username and password must match together. Usernames only need to be unique within a workspace.
2. **Each request:** the tenant comes from the signed-in user's own record. The app never accepts it from the browser.
3. **Each query:** filters by `tenantId`. Another business's enquiry returns "not found", even with its real id.
4. **The database:** links between records include `tenantId`, so an enquiry can't be assigned to another business's staff or branch even if the code has a mistake.
5. **Live updates and photos** follow the same rules: the event stream only sends a business's own events, filtered by branch, and photos are served only within their business.

To add a tenant for now, add a file in `apps/api/src/database/demo/` and run the seed again. Self-service sign-up is not built.

## Code structure

```
apps/
  api/                      NestJS, Prisma, PostgreSQL
    prisma/                 schema, migrations, seed script
    src/common/             guards, decorators, database connection
    src/database/           fictional demo data, one file per business
    src/features/           auth, users, branches, conversations, overview,
                            notifications (live stream), simulator
    test/                   API tests and the database checks
  web/                      React, Vite, Tailwind, shadcn-style components
    src/app/                routes and page layout
    src/config/             channel list, app settings
    src/components/ui/      shared components
    src/features/           auth, inbox, overview, users, profile,
                            connections, notifications, simulator
    e2e/                    Playwright browser tests and the screenshot script
docs/                       summary, test results, AI notes, screenshots
```

Good places to start reading:

- `apps/api/src/features/conversations/conversations.service.ts`: the ownership rules
- `apps/api/src/features/conversations/conversation.rules.ts`: who can see what
- `apps/api/src/features/notifications/notifications.service.ts`: the live stream and who receives what
- `apps/web/src/features/inbox/components/ReplyBox.tsx`: how the rule looks to staff
- `apps/web/src/config/channels.ts`: the channel types

## Commands

| Command | What it does |
| --- | --- |
| `pnpm dev` | Runs both apps for development |
| `pnpm db:setup` | Creates the database if needed, applies the migrations and loads the demo data |
| `pnpm typecheck` | Checks types in both apps |
| `pnpm build`, then `pnpm start` | Builds everything and serves the app and API from one server on port 3000 |
