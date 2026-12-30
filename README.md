# TradeRoom — Core MVP

Gujarati-first Next.js trading education platform. Current scope: email/password accounts, role selection at signup, educator-created teams, and students joining multiple teams. Educators can view their team member names and rename their own teams; both account types can edit their own profile name. Live practice chart rooms synchronize demo chart state, drawings and markers via Supabase Realtime. Charts are rendered using TradingView Lightweight Charts™ 5.4.0 (Apache-2.0); TradeRoom retains its own synchronized drawing tools and state. The price series is deterministic synthetic data, not market data. Free trial, paid memberships, payments and course promotion are deferred.

## Setup
1. Create a Supabase project. Apply `supabase/schema.sql` once to a new project, then `supabase/chart_rooms.sql`, then `supabase/team_profile_settings.sql`.
2. Use the project's API URL and publishable key as `NEXT_PUBLIC_SUPABASE_URL` and `NEXT_PUBLIC_SUPABASE_ANON_KEY`. Never include a secret/service-role key in browser code or Git.
3. In Supabase Authentication → URL Configuration set the Site URL to the deployed website, and add the corresponding redirect URL.
4. Run `npm ci` then `npm run dev` with the values in `.env.local` for local development.
5. On Vercel set the two public environment variables for production before deploying.

## Security model
Account type is a self-selected student/educator role at signup, stored by a restricted trigger in a protected profiles table. Subsequent metadata edits cannot change authorization. RLS permits educators to create only their own teams, students to join and leave only as themselves, and educators to read only their own team's member records. Users can read only their own profile and edit only its full name. Educators can rename their own teams and read a scoped roster of their own teams’ student display names and join dates; no email addresses or other profile data are returned. Team directory is visible to signed-in users. Chart rooms are automatically created for new teams. Only the owner can update the state; joined students can read. The database increments a revision on every update; clients subscribe to the filtered Postgres Changes stream and periodically reload the durable snapshot. `/chart-demo` is an offline practice preview. No payment, trial, trading recommendation or order execution features are implemented. Production educator verification, abuse prevention, email delivery, financial compliance and chart market-data rights require further work.


## Charting library attribution
TradingView Lightweight Charts™ — Copyright (c) 2026 TradingView, Inc. Licensed under the [Apache License 2.0](https://www.apache.org/licenses/LICENSE-2.0). [TradingView](https://www.tradingview.com/).
