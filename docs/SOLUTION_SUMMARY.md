# Omni-Inbox: solution summary

## The problem I chose to solve

The brief describes switching between apps, duplicate replies, missed enquiries, difficult handovers and little visibility for the owner. Most of these come from one gap: nobody can see who is responsible for an enquiry.

So the prototype is built on one rule: **every enquiry has one visible owner, and only that person can reply.**

| Priority | Problem | What the prototype does |
| --- | --- | --- |
| 1 | Switching between apps | One inbox for seven channels, each labelled with its source |
| 2 | Two people replying | Staff claim an enquiry; the server refuses replies from anyone else |
| 3 | Enquiries going unanswered | Longest-waiting customers come first and turn overdue after one hour. New messages notify the right branch at once |
| 4 | Someone is away | Their enquiries show "Needs cover"; a teammate takes over with the full history and notes |
| 5 | Owner's view | One page by branch and channel, where each count opens those enquiries |

## One product, many businesses

I assumed the client's inbox would run as a cloud service (SaaS) that other businesses could also use, so Omni-Inbox is multi-tenant. Each business has its own workspace, branches, staff and enquiries. The demo includes two fictional businesses to show they stay separate.

They share one database, and every record carries the business it belongs to. I chose this over a database per business because it is cheaper to run and simpler to update. The risk is one business seeing another's data, so separation is checked in the code, enforced again by the database's links, covered by seven tests, and confirmed by direct database checks.

## Users and workflow

- **Staff** see their own branch and "Unsorted", which holds messages that arrived without a branch. They use the Inbox, the Simulator and a branch-only Overview.
- **The owner** sees every branch, reassigns enquiries, adds users with a role, and manages channel connections. The owner does not reply.
- **Everyone** has a profile: name, job title, contact details and a photo shown next to their replies.

Message arrives → staff are notified → one claims it → replies → waits for the customer → resolves it. A new customer message reopens it with its history.

## Important assumptions

- **Branches are physical locations.** Each one gets enquiries from every channel.
- **A message's branch comes from the account it arrived on**, such as a branch's own WhatsApp number. Shared company accounts can't tell, so those messages go to Unsorted and staff move them.
- **Each person belongs to one business**, and staff to one branch.
- **Teams are small enough for staff to choose their own enquiries.**
- **One hour is a placeholder for "overdue".** The client should set the real target.
- **Covering is allowed only when the owner of the enquiry is away.** Otherwise the business owner reassigns it.
- **One customer on one channel has one continuing conversation.**
- **Staff may see their own branch's figures, but not other branches'.**

## What I deferred

Real channel connections (Connections and live notifications are working mockups), business sign-up and billing, password resets, automatic assignment and branch detection from the message text, AI-written replies, attachments, business hours, matching one customer across channels, a branch manager role, and trend reports. None of them are needed to test whether single ownership works.

## An alternative I considered

An off-the-shelf shared inbox would be faster to launch and already connects to these channels. If the client's needs are standard, it may be the better choice. This prototype helps them find out: they can try the ownership and handover rules before deciding to buy or build.

## Technical choices

- **NestJS, PostgreSQL and React** in one repository, with Prisma for the database.
- **Claiming is a single database update** that succeeds only if nobody owns the enquiry, so two claims at the same moment can't both win.
- **Live updates use server-sent events.** When something changes, the server tells only the people who can see that branch, and their screens fetch it again. A 30-second refresh remains as a safety net. Server-sent events are simpler than WebSockets, because screens only need to listen.
- **The inbox pages on the server** (25 at a time), and filters and search run in the database, so it stays fast with years of enquiries.
- **Testing in three layers:** API tests, browser tests in Chromium and Chrome on a separate database, and SQL checks of the stored data.

## Before a real rollout

- Connect the official channel APIs, including approvals and limits on late replies in WhatsApp and Messenger
- Handle duplicate, delayed and failed messages
- Move live updates to Redis or PostgreSQL notifications, so they work across several servers
- Add business sign-up, password resets and stronger sign-in; remove the simulator and demo accounts
- Add database row-level security as a further barrier between businesses, and usage limits for each one
- Move photos to file storage; review privacy, data retention, backups and monitoring
- Agree the overdue target and business hours for each branch
- Pilot with one branch first

The full, prioritised list is in [IMPROVEMENTS.md](IMPROVEMENTS.md).

## How I used AI

See [AI_USAGE.md](AI_USAGE.md).

## Time spent

About 3 hours:

- **Planning:** 30 minutes
- **Setup:** 30 minutes, including the project and installing dependencies
- **Building, testing and writing:** 2 hours, covering the features and mockups, testing, and these documents
