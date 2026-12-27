# FlatMate

Find a flat or a flatmate near you, then split the bills. A Next.js PWA by Ideation Studios.

This version is the frontend only. It runs on sample data in your browser so the screens and flows can be reviewed before the Supabase backend is built.

## Run it

```bash
npm install
npm run dev
```

Open http://localhost:3000 on your laptop, or on your phone over the same Wi-Fi using your laptop's IP address. On a phone you can use "Add to Home Screen" to install it like an app.

## What works now

- **Discover**: swipe right or left (or tap the buttons) on flats, or switch to "I have a room" to swipe on people. Each card shows a match score and why.
- **Matches**: a mutual like opens a WhatsApp chat.
- **Household**: add expenses, split equally or by amount, see who owes whom in the fewest payments, mark Paid or Pending, send reminders and the month-end summary to WhatsApp with UPI links, and post a vacancy in one tap.
- **Profile**: budget, distance, area and lifestyle habits. Changing them re-ranks Discover.

## Next steps

See `CLAUDE.md` for the build roadmap and `supabase/migrations/0001_init.sql` for the database schema.
