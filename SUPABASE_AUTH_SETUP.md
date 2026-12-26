# BEAUZEAD authentication setup

## Supabase project
- Project reference: `defimtsjzrkatgcojvsz`
- API URL: `https://defimtsjzrkatgcojvsz.supabase.co`
- Browser key: the project's publishable key is configured in `src/supabase.js`. It is designed for public frontend use and is protected by database grants and RLS.
- Server keys must never be added to this repository or browser code.

## First administrator bootstrap

The initial administrator is not created automatically and no password is hard-coded.

1. Open Supabase Dashboard → Edge Functions → Secrets:
   `https://supabase.com/dashboard/project/defimtsjzrkatgcojvsz/functions/secrets`
2. Add `BEAUZEAD_ADMIN_BOOTSTRAP_KEY` with a strong random value. Use at least 32 random bytes; save it in a password manager. Do not commit or share this value.
3. Open `https://beauzead.com/admin/setup`.
4. Create the first administrator using a full name, User ID, password (14+ characters), and the same one-time setup secret.
5. Sign in at `https://beauzead.com/admin/sign-in`.

The bootstrap claim is single-use and database-locked. Once the first super administrator has been created, the setup endpoint permanently refuses a second initial administrator. Subsequent accounts must be created through an authenticated administrative workflow.

## Sign-in behavior

- User ID is case-insensitive and is the login name shown to staff.
- Supabase Auth verifies the password against an internal synthetic email identity; users do not sign in with email.
- The synthetic address is only an internal Auth identifier. Do not use it for email delivery or password-reset email.
- Login attempts are rate-limited: 10 attempts per User ID and 30 per IP in 15 minutes.
- Disabled accounts are denied.
- Administrator dashboard access requires an active profile with an administrative role.
- Auth sessions persist in the browser and refresh through Supabase Auth.

## Current limitations

- Self-service password reset is not enabled. Password recovery must be an authenticated administrator operation until a separately verified recovery channel is configured.
- Employee workspace is not built yet.
- The corporate dashboard is still a frontend preview with sample rows. HR records, payroll, permissions, attendance, and uploads are not yet wired to their production tables.
- The first-admin setup secret must be set in Supabase Dashboard before the bootstrap screen becomes available.
