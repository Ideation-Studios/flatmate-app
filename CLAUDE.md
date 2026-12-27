# FlatMate

Tinder-style matching for flats and flatmates, plus household expense splitting. Chennai first (OMR corridor).
Owner: Mohammed Juzer, Ideation Studios.

## Platforms

One codebase, two targets, in this order:

1. **Web app first** (current focus). Responsive: phones and tablets get a bottom tab bar; from 900px the tabs become a left sidebar, sheets become centred dialogs, and from 1100px Household and Profile split into two columns. Breakpoints live in `app/globals.css` and the page `*.module.css` files.
2. **Phone apps second**: wrap the same Next.js app with Capacitor for the Play Store first (Android is most of the Chennai market), then the App Store. iOS needs real native features to pass review: push for payment reminders, contacts for inviting flatmates, camera for listing photos and bill scans.

Because of step 2, keep data access in `lib/data/*` and expose it through route handlers the Capacitor shell can call, not only through server actions.

## Current state

The frontend is done and runs on sample data (`lib/mock-data.ts`). There is no backend yet.
All app state lives in `components/AppProvider.tsx` (React context) and is saved to localStorage.

Sign-in is a demo only: `admin` / `12345` (`lib/auth.ts`), stored as a plain cookie that `middleware.ts` checks. Signed-out visitors go to `/login`; first-time users go through the `/welcome` questionnaire before the tabs. It branches on role: seekers answer area, budget and move-in; listers answer room (type, furnishing), rent and deposit, availability, flatmates and house rules (options in `lib/room.ts`, stored as `room` in AppProvider, columns in `supabase/migrations/0002_room_details.sql`). Both answer habits. A lister's rent drives the budget part of seekers' match scores. Not secure, replace with step 2 of the roadmap.

Screens outside the tabs (`app/(auth)/`): `login`, `welcome` (questionnaire, fills the profile and role).

Screens (App Router, all under `app/(tabs)/`):

- `discover`: ride-hailing style. Floating area search (`AreaSearch`, suggestions with result counts), a real map (`DiscoverMap`: MapLibre with free OpenFreeMap tiles, rent pins for rooms, avatar pins for people, dashed search radius) and a ranked results sheet (peeks or opens full on phones, left panel on wide screens). Tap a pin or row for details with Pass and Like. A Map/Swipe toggle switches to the one-card swipe deck (`SwipeView`). Distances are measured from the searched area (`lib/geo.ts`). AI match score and reasons, weekly free quota, Plus upsell
- `matches`: mutual likes, each opens a WhatsApp chat (no in-app chat in v1)
- `household`: monthly total and category bar, balances, fewest-payments settle-up, Paid/Pending toggle, reminders, add/delete expense (equal or custom split), month-end WhatsApp summary with UPI links, one-tap "Post vacancy"
- `profile`: budget, radius, area, lifestyle habits (these drive the match score)
- `assistant` (the Ask tab): chat with Claude about rooms, flatmates and house money. Each question sends a plain-text snapshot of the user's own data (`buildContext` in `lib/assistant.ts`); `app/api/assistant/route.ts` streams the reply as text. Needs `ANTHROPIC_API_KEY` in `.env.local` (server only); without it the screen says the assistant is not switched on yet. Model `claude-opus-5-6`, low effort, server-side refusal fallback on. Answers are told to use only the snapshot, write plain text with `- ` lists, and never use long dashes (`cleanDashes` also strips them).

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
- `lib/geo.ts`: searchable areas with centres (`AREA_CENTERS`, `AREAS`), haversine distance, `measureFrom` (distances from the searched centre), radius ring. Pure and tested.
- `lib/assistant.ts`: assistant context snapshot, request validation (`validateChat`), suggestions. Pure and tested; `app/api/assistant/route.test.ts` runs the route against a fake Claude server.
- `lib/format.ts`: INR formatting, local dates (never `toISOString` for dates), WhatsApp and UPI links.
- `lib/categories.ts`: expense categories, Lucide icons, colours.
- `components/`: `SwipeDeck` (drag, Pass/Details/Like buttons, arrow keys left/right/up, tap card for details sheet, one-time gesture tip), `CandidateCard` (photo-first card with facts overlaid and three plain reasons; `CandidateDetails` for the sheet), `DiscoverMap` (MapLibre map, pins are real buttons), `AreaSearch` (combobox), `MapTile` (drawn placeholder used in cards until photos), `Sheet` (bottom sheet dialog), `TabBar`, household sheets.
- `app/globals.css`: design tokens. Keep using the CSS variables, no hard-coded colours in components.

## Design rules (do not drift)

- Premium and calm, like a shipped native app, not an AI mock-up. White background, warm neutral surfaces (`--sur`, `--line`), near-black ink. Always light, even in device dark mode.
- Type: Inter for UI; Instrument Serif (`--serif`) for `h1`, `.h2` section titles and card titles, regular weight, with at most one italic accent word (`<em>`) in rose. Never serif for amounts or body text.
- Colour: rose `--rose` (the "mate" in the logo) for like, primary buttons, the active tab and selected options; `--rose-ink` for rose text on `--rose-l`; deep forest `--forest` for hero cards (Household month total, empty Matches) with white text and a white `.btn.light` button; blue `--blue` for links.
- Shape: pill buttons and segmented controls, 20px cards with a hairline border and `--shadow`, floating pill tab bar on phones where the active tab expands to show its label.
- Icons only from `lucide-react`. No emoji in UI.
- Touch targets at least 44px, inputs 16px, visible focus, respect reduced motion.
- No long dashes in any user-facing copy.
- Every swipe has a button and keyboard alternative.
- Every screen must work at phone width and on a laptop. Check both before calling UI work done.

## Roadmap (build in this order)

1. **Supabase setup**: `supabase init`, link the project, apply `supabase/migrations/0001_init.sql`. Add `@supabase/ssr` and create `lib/supabase/{client,server}.ts`. Env vars in `.env.example`.
2. **Auth**: phone OTP (Supabase Auth with an Indian SMS provider such as MSG91). Replace the demo login in `lib/auth.ts` and the cookie check in `middleware.ts`; keep the `/welcome` questionnaire as onboarding, saving to `profiles`.
3. **Household and expenses first** (the sticky part): replace `household` in AppProvider with server actions on `households`, `members`, `expenses`, `expense_splits`, `settlements`. Write equal splits out as rows too. Invite flatmates by phone; members without the app still get the WhatsApp summary.
4. **Listings**: create/edit listing with photos (Supabase Storage), map pin (location as PostGIS point). Replace `MapTile` with real photos; `location` on listings and seekers already drives the Discover map. Swap `AREA_CENTERS` for a geocoder (place search) and consider a paid tile provider at scale (OpenFreeMap is free but best effort).
5. **Swipe and match**: `nearby_listings` RPC for the feed, `swipes` table, a trigger or edge function that creates `matches` on mutual likes.
6. **AI matching**: embeddings in pgvector, recomputed only when a profile or listing changes. Score = rules + embedding similarity. Call Claude (through the same server-side SDK setup as the assistant) only to phrase the one-line reason for the top 10. Enforce the 10 per week free quota with `ai_usage`.
7. **PWA polish**: add a service worker (Serwist) for offline shell and install prompt.
8. **Later**: Plus payments (₹29/week via Razorpay), bill scan (OCR to expense), move-in photo checklist and deposit tracker, verified badge by work or college email, flatmate reviews only between people who shared a household.

## Conventions

- TypeScript strict. Server data access goes in `lib/data/*` once Supabase lands; components keep calling the same `useApp()` shape where possible.
- Money: whole rupees in UI, `numeric(12,2)` in the database. Round only for display and settlement.
- Dates: store `date` columns as local dates (`localISO()`), month keys as the first of the month.
- Keep `npm run typecheck`, `npm test` and `npm run build` passing before every commit.
