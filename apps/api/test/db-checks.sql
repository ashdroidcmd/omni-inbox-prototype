-- Database checks: run after the tests or a demo session.
--   psql -d <your database> -f apps/api/test/db-checks.sql
-- Every count should be 0, except the totals in checks 2, 8 and 9.
\pset footer off
\echo '1. Migrations applied'
select migration_name from _prisma_migrations where finished_at is not null order by 1;
\echo '2. Passwords: every one is an argon2id hash, none stored as plain text'
select count(*) as users, count(*) filter (where hashed_password like '$argon2id$%') as argon2id_hashes,
       count(*) filter (where hashed_password in ('demo1234','password123')) as plain_text from "user";
\echo '3. Roles: staff always have a branch, owners never do'
select count(*) filter (where 'STAFF' = any(role) and branch_id is null) as staff_without_branch,
       count(*) filter (where 'OWNER' = any(role) and branch_id is not null) as owner_with_branch,
       count(*) filter (where cardinality(role) = 0) as no_role from "user";
\echo '4. One owner rule: status and owner always agree'
select count(*) filter (where status = 'NEW' and owner_id is not null) as new_but_owned,
       count(*) filter (where status in ('ASSIGNED','WAITING_ON_CUSTOMER') and owner_id is null) as assigned_without_owner,
       count(*) filter (where status = 'RESOLVED' and waiting_since is not null) as resolved_but_waiting from conversation;
\echo '5. Tenant separation: no record points into another business'
select (select count(*) from conversation c join "user" u on u.id = c.owner_id where u.tenant_id <> c.tenant_id) as owner_other_tenant,
       (select count(*) from conversation c join branch b on b.id = c.branch_id where b.tenant_id <> c.tenant_id) as branch_other_tenant,
       (select count(*) from message m join conversation c on c.id = m.conversation_id where m.tenant_id <> c.tenant_id) as message_other_tenant,
       (select count(*) from message m join "user" u on u.id = m.sender_id where u.tenant_id <> m.tenant_id) as sender_other_tenant,
       (select count(*) from activity a join "user" u on u.id = a.user_id where u.tenant_id <> a.tenant_id) as activity_other_tenant;
\echo '6. Messages: customer messages have no sender, staff replies always do'
select count(*) filter (where direction = 'INBOUND' and sender_id is not null) as inbound_with_sender,
       count(*) filter (where direction = 'OUTBOUND' and sender_id is null) as outbound_without_sender from message;
\echo '7. One thread per customer per channel per business'
select count(*) as duplicate_threads from (select 1 from conversation group by tenant_id, channel, customer_handle having count(*) > 1) d;
\echo '8. Channels include Viber and Telegram'
select enum_range(null::"Channel") as channels;
\echo '9. Photos: real image bytes, small, and typed'
select count(*) as photos,
       count(*) filter (where avatar_type = 'image/jpeg' and substr(avatar,1,3) = '\xffd8ff'::bytea
                         or avatar_type = 'image/png' and substr(avatar,1,8) = '\x89504e470d0a1a0a'::bytea
                         or avatar_type = 'image/webp' and substr(avatar,9,4) = 'WEBP'::bytea) as valid_signature,
       max(octet_length(avatar)) as largest_bytes,
       count(*) filter (where avatar is not null and avatar_updated_at is null) as photo_without_version from profile where avatar is not null;
\echo '10. Profiles: optional fields stored as null, never empty text'
select count(*) filter (where job_title = '') as empty_job_titles, count(*) filter (where phone = '') as empty_phones from profile;
\echo '11. Emails and usernames are stored lower-case'
select count(*) filter (where email <> lower(email)) as mixed_case_emails, count(*) filter (where username <> lower(username)) as mixed_case_usernames from "user";
