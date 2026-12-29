# TradeRoom — Core MVP

Gujarati-first Next.js trading education platform. Current scope: email/password accounts, role selection at signup, educator-created teams, and students joining multiple teams. Live interactive chart synchronization is the next milestone. Free trial, paid memberships, payments and course promotion are deferred.

## Setup
1. Create a Supabase project. Apply `supabase/schema.sql` once to a new project.
2. Use the project's API URL and publishable key as `NEXT_PUBLIC_SUPABASE_URL` and `NEXT_PUBLIC_SUPABASE_ANON_KEY`. Never include a secret/service-role key in browser code or Git.
3. In Supabase Authentication → URL Configuration set the Site URL to the deployed website, and add the corresponding redirect URL.
4. Run `npm install` then `npm run dev` with the values in `.env.local` for local development.
5. On Vercel set the two public environment variables for production before deploying.

## Security model
Account type is a self-selected student/educator role at signup, stored by a restricted trigger in a protected profiles table. Subsequent metadata edits cannot change authorization. RLS permits educators to create only their own teams, students to join and leave only as themselves, and educators to read only their own team's member records. Users can read only their own profile. Team directory is visible to signed-in users. No payment, trial, trading recommendation or order execution features are implemented. Production educator verification, abuse prevention, email delivery, financial compliance and chart market-data rights require further work.
