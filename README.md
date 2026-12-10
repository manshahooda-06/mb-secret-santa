# Secret Santa

Node + Express API, Supabase Postgres, and a no-build mobile front end.

## Setup
1. Create a Supabase project, open **SQL editor**, run `supabase/schema.sql`.
2. `cp .env.example .env` and fill in `SUPABASE_URL`, `SUPABASE_SERVICE_ROLE_KEY` (Project settings > API) and a long random `JWT_SECRET`.
3. `npm install && npm test && npm start`, then open http://localhost:3000.

## How privacy works
- RLS is on with no policies, so the public anon key reads nothing. Only the server uses the service role key (never put it in `public/`).
- PINs are bcrypt hashed. Participants replace the organiser's PIN on first sign-in.
- The only endpoint that returns an assignment is `GET /api/me/giftee`, and only to the giver. No admin route returns assignments or PIN hashes.
- Limit: whoever hosts the database and server could still read the tables. For a stricter guarantee, encrypt each assignment with a key derived from the receiver-side PIN.

## Flows
Organiser: `#/` welcome > `#/new/1-4` wizard > share screen > `#/admin/<slug>` dashboard (poll 6s, reset PIN, remove, draw, redraw).
Participant: `#/g/<slug>` invite > pick name > PIN (5 tries then 30s, doubling cooldown) > set own PIN > questionnaire > waiting tree (poll 5s) > hold to unwrap > giftee page.
