# Resibond enquiry portal

The enquiry portal uses Supabase as the system of record. Email is an alert only, so an email outage never loses an enquiry.

MFA is required for portal access. See [Authenticator MFA](mfa.md) for enrollment, database requirements and recovery.

## Production setup

1. Apply `supabase/migrations/202607210001_lead_capture.sql` if the base lead tables do not exist.
2. Apply `supabase/migrations/202609110001_enquiry_workflow.sql` to add routing and follow-up fields.
3. Apply `supabase/migrations/202609110002_multi_user_admin.sql` for staff profiles, revocable sessions, roles and activity history.
4. Configure `SUPABASE_URL`, `SUPABASE_SERVICE_ROLE_KEY`, `SUPABASE_ANON_KEY`, and a random `ADMIN_SESSION_SECRET` of at least 32 characters in Vercel. The session secret is required locally as well.
5. Create the first user in Supabase Authentication, then insert the matching profile as shown below. Further users can be invited under **Team access**.
6. Keep `ADMIN_EMAIL` and `ADMIN_PASSWORD_HASH` temporarily during migration; they provide legacy super-administrator access. Remove them after the first Supabase administrator has successfully signed in.
7. To enable email alerts, verify the sending domain with Resend and configure `RESEND_API_KEY`, `ENQUIRY_FROM_EMAIL`, and `ENQUIRY_NOTIFICATION_TO`.

```sql
insert into public.admin_profiles (user_id, email, full_name, role, team)
select id, email, 'Portal administrator', 'super_admin', 'customer-care'
from auth.users
where email = 'admin@resibond.in';
```

Never expose the Supabase service-role key or Resend key through a `NEXT_PUBLIC_` variable. Row-level security is enabled and there are no public table policies; lead access is server-side only.

## Automatic routing

| Enquiry type | Initial team | Initial priority |
| --- | --- | --- |
| Product selection | Technical | Normal |
| Technical support | Technical | High |
| Project / specification | Sales | High |
| Dealer / distributor | Distribution | Normal |
| Product availability | Sales | Normal |
| Technical document | Technical | Normal |
| Complaint / product issue | Quality | Urgent |
| General | Customer care | Normal |

Admins can change the status, priority, team, individual owner, follow-up time, and internal notes. CSV export includes all workflow fields.

## Roles and access

- **Super admin:** all enquiries, exports, edits, transfers, and staff management.
- **Manager:** all enquiries, exports, edits, and transfers between teams.
- **Agent:** only enquiries routed to their team; can update those enquiries but cannot transfer them.
- **Viewer:** read-only access to enquiries routed to their team.

Portal sessions are stored as hashes, expire after 12 hours, and are revoked at sign-out. Every lead edit is recorded with the staff member, timestamp and changed values.

## Recommended operating process

- Review new and urgent enquiries at least twice each business day.
- Assign a named owner before moving a record to `Assigned`.
- Record contact attempts and add a next follow-up date when a response is pending.
- Use `Converted` only when the enquiry produces a confirmed commercial outcome.
- Use `Closed` for resolved enquiries and `Spam` only for invalid submissions.
