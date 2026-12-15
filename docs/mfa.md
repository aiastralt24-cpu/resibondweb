# Authenticator MFA

MFA is required for every CMS editor and administrator and every lead-portal staff member, including the optional legacy administrator. The two areas enroll separately. Password-only sessions cannot access protected CMS content or the lead portal.

## Enrollment and sign-in

1. Sign in at `/cms` or `/admin/login`.
2. On the verification screen, select **Set up authenticator** and scan the QR code with an authenticator app. The setup key can also be entered manually.
3. Enter the six-digit code and save the eight single-use recovery codes in a secure location. They are shown once.
4. On subsequent sign-ins, enter a current authenticator code or one unused recovery code. A code cannot be reused.

Existing users must enroll at their next sign-in. Keep at least two administrators enrolled before rollout. The verification screen and account security links provide access to recovery management. Administrators can reset another account in the same area after a recent MFA sign-in. A reset invalidates that account's MFA tickets and requires enrollment again.

## Configuration

Set `MFA_ENCRYPTION_KEY` in the server environment to 32 random bytes encoded as 64 hexadecimal characters. Generate one with `openssl rand -hex 32`. Keep it stable, secret, and backed up in your secret manager. Never expose it through a public environment variable. The local development key is stored in the ignored `.env.local` file. Restart the development server after changing it.

The key encrypts authenticator secrets and signs MFA tickets. Losing or rotating it invalidates existing authenticator enrollment and recovery codes. Plan a controlled reset and re-enrollment if rotation is necessary. Production startup requires the key.

Both CMS and portal MFA records live in the Payload database. Back up that database. The portal now requires the Payload database to be available for sign-in verification. The CMS origin must be configured as described in [Payload setup](payload-cms-setup.md).

## Database deployment

The `migrations` directory contains a PostgreSQL baseline and an incremental MFA migration. For a new empty database, apply both with `npm run cms:migrate` using the production environment variables.

For an existing Payload database without migration history, **do not run the baseline blindly**. Back up the database, compare its schema with the baseline, and have your database administrator record the verified baseline as applied in Payload's migration history before applying the MFA migration. If the schema differs, reconcile it in staging first. Review migration status and test sign-in in staging before production.

## Emergency recovery

If no other administrator can sign in, an operator with database access can reset one account using the local command below. First verify the person's identity and the database host. The command removes only the selected MFA credential. It does not change the password or grant a session.

```sh
npm run mfa:reset -- --confirm cms:123 --database db.example.com
npm run mfa:reset -- --confirm portal:USER_UUID --database db.example.com
```

Supply the correct server environment, including `DATABASE_URL` and production settings, through your secret manager. For a local SQLite database, use `--database sqlite-local` and load the intended environment explicitly, for example with `node --env-file=.env.local --import tsx scripts/reset-mfa.mts --confirm cms:123 --database sqlite-local`. CMS IDs appear in user edit URLs. Portal IDs are the staff user IDs in Supabase. The legacy portal ID is `legacy-admin`.

Expired rate-limit and TOTP replay events can be removed after their `expiresAt` timestamp. Retain recovery and enrollment events while the corresponding credential exists. Never log setup keys or recovery codes.
