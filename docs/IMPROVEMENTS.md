# Omni-Inbox: improvements

What I would build next, in order. The first group is needed before real customers use it. The rest depends on what the pilot shows.

The current limitations are listed in [TEST_SCENARIOS.md](TEST_SCENARIOS.md#known-issues-and-limitations).

## 1. Before a pilot

| Improvement | Why | Rough approach |
| --- | --- | --- |
| **Real channel connections** | Messages are simulated, and Connections only saves to the browser. | Use the official APIs: Meta (Messenger, Instagram, WhatsApp Cloud API), Viber, Telegram Bot API, email by IMAP or an inbound-mail service, a website chat widget. Store each linked account and its branch in the database. Respect the WhatsApp and Messenger 24-hour reply windows and message templates. |
| **Reliable message handling** | Webhooks can arrive twice, late or out of order. | Store each channel's message id with a unique index so repeats are ignored. Queue outgoing replies and retry failures, then show "Sending", "Sent" or "Failed" on each reply. |
| **Live updates across several servers** | Events are kept in one server's memory. | Publish through PostgreSQL `LISTEN/NOTIFY` or Redis. Save notifications in a table so they survive a reload and can be marked as read. |
| **Accounts and sign-in** | New businesses are added by script, and there are no password resets. | Business sign-up, email invites for staff, password reset, optional two-step sign-in, and a session list with "sign out everywhere". |
| **Remove demo-only parts** | Anyone signed in can use the simulator and reset their business's data. | Keep the simulator and reset only in development builds, and remove the demo accounts. |
| **A second barrier between businesses** | Separation relies on the code and database links. | PostgreSQL row-level security on `tenantId`, set for each request, plus a test that tries to read another business's data. |
| **Privacy and operations** | Customer messages are personal data. | Data retention and deletion on request, backups, error monitoring, an audit log of who viewed or changed what, and usage limits for each business. |

## 2. Make the daily work easier

| Improvement | Why |
| --- | --- |
| **Business hours and overdue targets for each branch** | Overdue counts every hour, including nights and weekends. Each branch should set its own hours and target. |
| **Automatic away** | Away is a manual switch. Use the staff rota, or set someone away after a period with no activity. |
| **Suggested assignment** | Suggest who should take an unclaimed enquiry based on branch, current workload and who spoke to the customer before. Staff still choose. |
| **Branch detection for shared accounts** | Use the location the customer mentions, such as "Makati", to suggest a branch for Unsorted enquiries. A person confirms it. |
| **One customer across channels** | The same customer on two channels appears as two conversations. Link them by phone or email, with a manual merge. |
| **Attachments** | Customers send photos of their car, and staff send quotes as PDFs. Store them in file storage, not the database. |
| **Saved replies and AI drafts** | Reusable answers for common questions, and an optional AI-drafted reply that staff edit before sending. |
| **Branch manager role** | A role between owner and staff that can reassign and see figures for one branch. |
| **Stable paging** | Paging counts by position, so an enquiry can move to a page already loaded. Use cursor paging on the sort fields. |

## 3. Reporting

- First reply time, resolution time and overdue rate by branch, channel and person, over time
- Busiest hours and days, to plan staffing
- Customer satisfaction after an enquiry is resolved
- Export to CSV

## 4. Technical clean-up

- Move photos to file storage such as S3, with resized copies
- Add a test environment in continuous integration that runs the API tests, the browser tests and the SQL checks on every change
- Load-test the inbox with a large demo business, for example 100 branches and a million messages
- Add an API description (OpenAPI) for the endpoints the channel connectors will use
- Make the web app installable with push notifications for staff on mobile

## How to decide the order

Pilot with one branch first. Measure first reply time and overdue enquiries before and after. Then let what staff ask for choose between groups 2 and 3.
