# FlatMate

Tinder-style matching for flats and flatmates, plus household expense splitting. Chennai first (OMR corridor).
Owner: Mohammed Juzer, Ideation Studios.

## Current state

The frontend is done and runs on sample data (`lib/mock-data.ts`). There is no backend yet.
All app state lives in `components/AppProvider.tsx` (React context) and is saved to localStorage.

Screens (App Router, all under `app/(tabs)/`):

- `discover`: swipe deck of listings (seeker) or seekers (lister), AI match score and reasons, weekly free quota, Plus upsell
- `matches`: mutual likes, each opens a WhatsApp chat (no in-app chat in v1)
- `household`: monthly total and category bar, balances, fewest-payments settle-up, Paid/Pending toggle, reminders, add/delete expense (equal or custom split), month-end WhatsApp summary with UPI links, one-tap "Post vacancy"
- `profile`: budget, radius, area, lifestyle habits (these drive the match score)

## Commands

```bash
npm install
npm run dev        # http://localhost:3000
npm run build
npm run typecheck
npm test           # vitest, split engine tests in lib/split.test.ts
node scripts/make-icons.mjs   # regenerate PWA icons
```

## Code map

- `lib/types.ts`: domain types. Field names mirror `supabase/migrations/0001_init.sql`.
- `lib/split.ts`: ledger, settlement (greedy fewest payments), per-head costs, split validation. Pure functions, keep them pure and tested.
- `lib/matching.ts`: rule-based score (budget 35, distance 25, habits 8 each, capped at 99) and the habit catalogue.
- `lib/format.ts`: INR formatting, local dates (never `toISOString` for dates), WhatsApp and UPI links.
- `lib/categories.ts`: expense categories, Lucide icons, colours.
- `components/`: `SwipeDeck` (pointer drag, buttons, arrow keys), `CandidateCard`, `MapTile` (drawn map placeholder until photos), `Sheet` (bottom sheet dialog), `TabBar`, household sheets.
- `app/globals.css`: design tokens. Keep using the CSS variables, no hard-coded colours in components.

## Design rules (do not drift)

- Looks like a shipped native app, not an AI mock-up: white surfaces, near-black ink, rose `--rose` for like/primary, blue `--blue` for links, Inter.
- Icons only from `lucide-react`. No emoji in UI.
- Touch targets at least 44px, inputs 16px, visible focus, respect reduced motion.
- No long dashes in any user-facing copy.
- Every swipe has a button and keyboard alternative.

## Roadmap (build in this order)

1. **Supabase setup**: `supabase init`, link the project, apply `supabase/migrations/0001_init.sql`. Add `@supabase/ssr` and create `lib/supabase/{client,server}.ts`. Env vars in `.env.example`.
2. **Auth**: phone OTP (Supabase Auth with an Indian SMS provider such as MSG91), onboarding to pick role and fill habits. Protect `(tabs)` with middleware.
3. **Household and expenses first** (the sticky part): replace `household` in AppProvider with server actions on `households`, `members`, `expenses`, `expense_splits`, `settlements`. Write equal splits out as rows too. Invite flatmates by phone; members without the app still get the WhatsApp summary.
4. **Listings**: create/edit listing with photos (Supabase Storage), map pin (location as PostGIS point). Replace `MapTile` with real photos plus a small map.
5. **Swipe and match**: `nearby_listings` RPC for the feed, `swipes` table, a trigger or edge function that creates `matches` on mutual likes.
6. **AI matching**: embeddings in pgvector, recomputed only when a profile or listing changes. Score = rules + embedding similarity. Call the LLM (Gemini Flash or Claude Haiku) only to phrase the one-line reason for the top 10. Enforce the 10 per week free quota with `ai_usage`.
7. **PWA polish**: add a service worker (Serwist) for offline shell and install prompt.
8. **Later**: Plus payments (₹29/week via Razorpay), bill scan (OCR to expense), move-in photo checklist and deposit tracker, verified badge by work or college email, flatmate reviews only between people who shared a household.

## Conventions

- TypeScript strict. Server data access goes in `lib/data/*` once Supabase lands; components keep calling the same `useApp()` shape where possible.
- Money: whole rupees in UI, `numeric(12,2)` in the database. Round only for display and settlement.
- Dates: store `date` columns as local dates (`localISO()`), month keys as the first of the month.
- Keep `npm run typecheck`, `npm test` and `npm run build` passing before every commit.
