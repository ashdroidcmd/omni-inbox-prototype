# Omni-Inbox: test scenarios

Last run on 22 December 2026. How to run every check is in the [README](../README.md#testing).

**Checked by** names what confirmed each result:

- **Jest:** API tests in `apps/api/test/inbox.spec.ts`
- **Playwright:** browser tests in `apps/web/e2e/`, run in Chromium and in Google Chrome. Each opens real screens with a separate browser session per user.
- **DB check:** SQL run against the database after the tests, in `apps/api/test/db-checks.sql`
- **Screenshot review:** the README screenshots, taken from the demo data and reviewed by eye

## The five scenarios

| # | Scenario | Expected | Actual | Checked by |
| --- | --- | --- | --- | --- |
| 1 | A WhatsApp message arrives without a branch, then is sent to Cebu | It appears in Unsorted labelled WhatsApp. After the move, Cebu staff see it and Makati staff don't | As expected | Jest; DB check 5 (no record points into another business) |
| 2 | Ana and Ben claim the same enquiry at the same moment | One succeeds. The other is told who is handling it and can't reply | As expected in 10 of 10 rounds through the API, and in the browser with two users clicking together. A double click by one person sends one claim and shows no error | Jest; Playwright; DB check 4 (status and owner always agree) |
| 3 | A customer waits more than one hour | The enquiry shows as overdue in the inbox and adds one to its branch in the overview | As expected. The test moves the waiting time back instead of waiting an hour | Jest; screenshot review (overdue counts and red waiting times) |
| 4 | Ana goes away and Ben takes over her enquiry | It shows "Needs cover". Ben sees the messages and notes and can reply; Ana can't. Ana is notified | As expected. Ben is refused if he tries before Ana is away | Jest; Playwright (live notification to the person affected) |
| 5 | A customer writes again after their enquiry was resolved | It reopens with the same owner and its full history | As expected | Jest |

**Results: Jest 16 of 16 passed. Playwright 67 of 67 passed in Chromium and 67 of 67 in Google Chrome.**

## What else is checked

**Roles and access** (Jest, Playwright)

- Staff see Overview, Inbox and Simulator. Opening Users or Connections sends them to the inbox, and the API refuses them with 403.
- The staff overview shows only their branch and Unsorted, and only their branch's team.
- Only the owner can reassign an enquiry, add users or turn accounts off. Owners can't turn off their own account.
- Turning an account off ends that person's open session at once.

**Separation between businesses** (Jest: 7 tests; DB check 5)

- The same username signs in to the right business.
- Lists, staff, branches, overview totals, live events and photos include only that business.
- Every action on another business's enquiry is refused, even with its real id.
- The database itself rejects a link between two businesses.

**Live updates, paging and search** (Playwright)

- A claim or reply appears on a teammate's open screen within 3 seconds, while polling only runs every 30. This shows it arrived over the live stream.
- A new enquiry reaches its branch's staff and the owner, and never another branch's staff. Unsorted reaches everyone.
- The inbox loads 25 at a time and loads more on scroll, with no enquiry shown twice.
- Search runs on the server and finds words in older messages, not only the latest one.

**Profiles, users and connections** (Playwright; DB checks 2, 3, 9, 10)

- New staff and owners can sign in with the right access. A taken username or email is refused with a clear message.
- Profile changes appear next to the person's replies. A photo appears in the sidebar, the thread and the overview.
- Connections: connect, route to a branch, survive a reload, disconnect and reset.

**Screens and layout** (Playwright; screenshot review)

- No page scrolls sideways at 375, 768, 1024 or 1440 px wide.
- Dark mode is applied before the page first appears, so it never flashes white.
- The sidebar collapses to icons and remembers it.
- No page logs an error or a React warning during any test.

## Edge cases: bugs found and fixed

Each was found by a test, fixed, and is now covered by that test.

| Edge case | What happened | Fix |
| --- | --- | --- |
| Search for `%` or `_` | Matched every enquiry, because the database treats them as wildcards | They are now searched as plain characters |
| One person double-clicks **Claim** | The second click showed "already handled" as an error | Claiming an enquiry you already own now succeeds quietly |
| A request body over the size limit, or broken JSON | The API answered "404 Cannot PUT", which looks like a missing page | Now 413 "too large" or 400 "not valid JSON" |
| Seven channel filters plus the branch filter | Overflowed the inbox column by 92 px for owners | The filter row now wraps |
| Phone width | The customer's name was cut off by the status badge and Details label | Both are compact on phones |
| Text that looks like HTML in names and messages | Checked: shown as text, never run | No change needed |
| A file that isn't really an image, renamed `.png` | Checked: refused by the server, which reads the file's first bytes | No change needed |
| Paging past the end, a page size of 0 or 1,000, or an unknown view | Checked: empty page or 400 | No change needed |
| An unknown enquiry id or page address | Checked: a friendly message or the inbox, never a crash | No change needed |

## Database checks

Run on the test database after the test run and screenshots. Every result was as expected.

| # | Check | Result |
| --- | --- | --- |
| 1 | All migrations applied | 4 of 4 |
| 2 | Passwords are hashed with argon2id, none stored as plain text | All users hashed, 0 plain text |
| 3 | Staff always have a branch, owners never do, everyone has a role | 0 exceptions |
| 4 | Status and owner always agree (new = no owner; assigned = owner; resolved = not waiting) | 0 exceptions |
| 5 | No enquiry, message, sender or activity points into another business | 0 in each of 5 checks |
| 6 | Customer messages have no sender; staff replies always do | 0 exceptions |
| 7 | One thread per customer, per channel, per business | 0 duplicates |
| 8 | Channels include Viber and Telegram | 7 channels |
| 9 | Photos are real images, small, and versioned | 4 of 4 valid; largest 6.4 KB |
| 10 | Empty job titles and phone numbers are stored as "no value", never as blank text | 0 blanks |
| 11 | Emails and usernames are stored lower-case | 0 exceptions |

## Known issues and limitations

Planned fixes are in [IMPROVEMENTS.md](IMPROVEMENTS.md).

- **Channels are simulated.** Replies are saved in the app but not sent anywhere. **Connections** is a mockup that saves to the browser only.
- **Live updates and notifications are a mockup.** They are kept in the server's memory, reach only people online now, and the notification list empties on reload. With more than one server they would need Redis or PostgreSQL notifications.
- **Paging counts by position.** If many enquiries change while someone scrolls, one can move to a page already loaded. The list never shows one twice.
- **New businesses are added by script.** There is no sign-up, billing or password reset.
- **Separation relies on the code and database links.** Row-level security is not set up yet.
- **One account per browser.** Use a private window for a second user.
- **Overdue counts every hour,** including nights and weekends.
- **Away is a manual switch.** If someone forgets it, the owner must reassign their enquiries.
- **The same customer on two channels** appears as two conversations.
- **Any signed-in user can use the simulator and reset the demo data** for their own business.
- **Demo waiting times keep running.** Reset the data before a demo to refresh them.
- **Photos are stored in the database.** Fine for small square photos; file storage would suit larger files.
