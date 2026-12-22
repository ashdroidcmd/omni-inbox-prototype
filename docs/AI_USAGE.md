# How I used AI

## Tools and how I used them

I used Claude (Claude Opus 5.5 in Claude Code, inside VS Code) to discuss the scope, write most of the code and tests, take the screenshots and draft these documents. Through Claude Code I also used Playwright and Chrome DevTools to test in Chromium and Google Chrome, and psql to check the database. I set the environment configuration myself, decided what to build and what to mock, and reviewed and ran each change before asking for the next.

I worked in short rounds: I asked for one change, reviewed what came back, ran it, and asked for the next. Examples of what I asked for:

- fixing the API connection error when the web app first ran
- dark mode, a collapsible sidebar and a full-width overview
- roles, so staff get Inbox and Simulator while owners get everything, and owners can add users with a role
- a Connections page for the channels (a mockup), then Viber and Telegram
- staff profiles with a photo shown on their replies
- notifications and live updates over server-sent events (mockups), and paging for the inbox
- end-to-end and edge-case testing, database checks and screenshots

## Decisions I made

- **The product:** a multi-tenant cloud product, with an auto repair business as the example.
- **The stack:** NestJS with PostgreSQL, a feature-based folder structure, and Tailwind with shadcn-style components.
- **Sign-in:** username and password, based on a pattern I already knew.
- **What "branches" means:** physical locations, not social media accounts. I confirmed this reading of the brief with Claude before building on it.
- **Who sees the overview:** staff see the overview too, limited to their own branch.
- **What to build as mockups:** Connections, notifications and live updates, rather than real integrations.
- **How to set it up:** the assessor runs it on their own PostgreSQL. I removed the Docker setup.

## Suggestions I changed or rejected

- **Express with SQLite:** Claude first recommended Express with SQLite because it was quicker to set up. I chose NestJS with PostgreSQL because it is the stack I always use and am comfortable with.
- **The API port:** Claude's example settings used port 3010. I changed them to 3000. Claude then made 3000 the default everywhere, so a fresh clone works without extra settings.

## How I checked the result

- **By hand, first:** I tested every feature myself in the browser after each change, before the automated tests were written. I covered each role, each screen, the claim and handover flow, live updates and notifications, and the edge cases I could think of.
- **API tests:** 16 tests cover the five scenarios, sign-in, permissions and separation between businesses.
- **Browser tests:** 67 tests drive every screen with separate users, in Chromium and in my installed Google Chrome. They run on their own database, so my demo data is never touched.
- **Edge cases:** the browser tests found five real bugs, which were then fixed. Search treated `%` as a wildcard. A double-click on Claim showed an error. Oversized uploads returned a misleading 404. The inbox filters overflowed. Names were cut off on phones. Details are in [TEST_SCENARIOS.md](TEST_SCENARIOS.md).
- **Database checks:** SQL queries confirmed what is actually stored:
  - passwords are hashed
  - no record links two businesses
  - status and owner always agree
  - photos are real images
- **Screenshots:** I reviewed the screenshots of every screen. That review found the cramped notification header and the cut-off filters.
