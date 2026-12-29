# TradeRoom — Vercel starter

Gujarati-first Next.js starter with:
- Landing page
- Supabase email/password signup and login
- Student/Educator role selection
- Authenticated dashboard
- Initial PostgreSQL schema with 3-day trial fields and multiple-team membership model

## 1. Requirements
- Node.js 20+
- A Supabase project
- GitHub account (for the easiest Vercel deployment)
- Vercel account

## 2. Configure Supabase
1. Create a project at https://supabase.com
2. In Project Settings → API, copy the Project URL and anon/public key.
3. In Authentication → URL Configuration, set Site URL to your eventual Vercel URL.
4. For local development, add `http://localhost:3000` to Redirect URLs.
5. Open SQL Editor and run `supabase/schema.sql`.

## 3. Run locally
```bash
npm install
cp .env.example .env.local
# Fill in NEXT_PUBLIC_SUPABASE_URL and NEXT_PUBLIC_SUPABASE_ANON_KEY
npm run dev
```
Open http://localhost:3000.

## 4. Deploy to Vercel
1. Push this folder to a new GitHub repository.
2. In Vercel choose Add New → Project and import that repository.
3. Add these Environment Variables in Vercel:
   - `NEXT_PUBLIC_SUPABASE_URL`
   - `NEXT_PUBLIC_SUPABASE_ANON_KEY`
4. Deploy. Vercel assigns a `*.vercel.app` URL.
5. Add that URL to Supabase Authentication → URL Configuration (Site URL and Redirect URLs).

## Important production work still required
This is a deployable starter, not a finished trading platform. Before public launch:
- Add server-side profile creation and trusted role assignment. Never trust signup metadata as authorization.
- Add strict RLS policies and server-side membership/trial creation. Enforce one 3-day trial per student per team on the server.
- Add payment gateway integration with verified webhooks and an auditable ledger. Commission policy is 10% platform / 90% educator before separately assessed fees and taxes, subject to legal/provider review.
- Add real market-data licensing and a permitted charting library.
- Implement authenticated WebSocket chart events, replay/reconnect, educator permissions and view-only student controls.
- Add educator KYC, payout controls, audit logs, abuse prevention, privacy policy and India legal/compliance review.
- Do not use this starter to issue or auto-execute trading orders.
