# Claude Code prompts: Social Listening Outreach Agent

How to use this:
- Put `CLAUDE.md` in the root of your repo first. Claude Code reads it automatically every session.
- Run one prompt at a time. After each one: read the code, run the app, test it, then commit.
- Suggested commit messages are under each prompt. Several small commits per phase is even better.
- If you don't understand something Claude Code wrote, ask it: "Explain this file line by line."

Day plan:
- Fri: phases 0–2
- Sat: phases 3–4
- Sun: phases 5–6
- Mon: phases 7–8
- Tue: phases 9–10
- Wed: video, write-up, submit

---

## Phase 0: Project setup

```
Read CLAUDE.md. Set up the project:
- Next.js (App Router) with TypeScript strict, Tailwind, ESLint, src/ directory
- shadcn/ui initialized, with button, input, card, badge, textarea, table, dialog, sonner (toasts)
- Prettier config
- .gitignore that includes .env and .env*.local
- .env.example with placeholders: DATABASE_URL, BETTER_AUTH_SECRET, BETTER_AUTH_URL,
  ANTHROPIC_API_KEY, CLASSIFY_MODEL, DRAFT_MODEL, BLUESKY_HANDLE, BLUESKY_APP_PASSWORD,
  DEMO_MODE
- A short README with: project title, one-paragraph description, "Getting started" steps
- Create the folder structure from CLAUDE.md with empty placeholder files where useful

Give me a plan first, then do it, then explain what you created.
```
Commits: `chore: initialize Next.js project with TypeScript and Tailwind`, `chore: add shadcn/ui and Prettier`, `docs: add README and env example`

---

## Phase 1: Database schema

```
Set up Prisma with PostgreSQL. Create src/lib/db.ts (Prisma client singleton for Next.js).

Design the schema for:
- Search: id, userId, keywords (string array), sources (string array), createdAt, resultCount
- Post: id, source ("bluesky" | "mastodon" | "sample"), externalId, url, authorHandle,
  authorName, text, postedAt, fetchedAt, searchId.
  Unique constraint on (source, externalId) so the same post is never stored twice.
  Lead status fields: status enum (NEW, APPROVED, REJECTED, CONTACTED),
  reviewedById (nullable, relation to User), reviewedAt, finalMessage (the approved text)
- Analysis (one per post): isLifeEvent, eventType enum (NEW_BABY, NEW_HOME, LOSS_OF_PARENT,
  NEW_BUSINESS, MARRIAGE, OTHER, NONE), confidence (float 0–1), sensitive (bool),
  reasoning (short text), model, createdAt, and a failed flag
- Draft: id, postId, content, model, createdAt (a post can have several drafts if regenerated)

Leave space for Better Auth's user/session/account tables (we add auth next phase).
Only store what we need about authors: handle, display name, post text, link. No profiles.

Explain each model and relation to me, then run the first migration.
```
Commits: `feat: add Prisma schema for searches, posts, analyses and drafts`, `chore: add initial migration`

---

## Phase 2: User accounts

```
Add user accounts with Better Auth (email + password), using the Prisma adapter.
- src/lib/auth.ts server config, auth client for React
- Generate/merge the Better Auth tables into the Prisma schema and migrate
- Pages: /login and /signup (shadcn forms, Zod validation, error messages)
- Protect all app routes (/search, /leads...) so logged-out users go to /login
- A simple app layout with a top nav: Search, Leads, user email, Logout
- Searches belong to the user who ran them. Leads are visible to the whole team,
  but every review action records which user did it.
- Add a seed script (prisma/seed.ts) that creates a demo user: demo@example.com / a password
  from env DEMO_PASSWORD, so reviewers can log in easily

Plan first, then implement, then explain how the auth flow works step by step.
```
Commits: `feat: add Better Auth with email and password`, `feat: add login and signup pages`, `feat: protect app routes and add navigation`, `chore: add seed script with demo user`

---

## Phase 3: Source adapters

```
Create the data source layer in src/lib/sources/.

1. types.ts: a RawPost type (source, externalId, url, authorHandle, authorName, text, postedAt)
   and a SourceAdapter interface: { name: string; search(keywords: string[], opts: { limit: number }): Promise<RawPost[]> }

2. bluesky.ts: uses @atproto/api. Log in with BLUESKY_HANDLE and BLUESKY_APP_PASSWORD
   (an app password, not the main password), reuse the session, call
   app.bsky.feed.searchPosts with sort "latest" and lang "en". Search each keyword,
   build the public bsky.app post URL from the author handle and post rkey.
   Handle errors and rate limits gracefully (return what we have + log a warning).

3. sample.ts: ~30 realistic, clearly fictional English posts covering all life events
   plus some noise ("baby shark", "my car is my baby", "house of the dragon") so the AI
   filter has something to reject. Filter them by keyword match.

4. index.ts: a registry, getAdapters(names), and a fallback: if DEMO_MODE=true or every
   real source fails, use the sample adapter and tell the UI it's sample data.

Write a small script (scripts/test-bluesky.ts) I can run to check Bluesky search works.
Explain the adapter pattern and why it makes adding new sources easy.
```
Commits: `feat: add SourceAdapter interface`, `feat: add Bluesky search adapter`, `feat: add sample data adapter with fallback`

---

## Phase 4: Search flow

```
Build the search feature.
- /search page: input for keywords/hashtags (comma separated, shown as chips),
  checkboxes for sources, a "Search" button, loading state
- A server action or API route that: validates input with Zod, creates a Search row,
  runs the selected adapters, deduplicates, upserts Posts (skip ones already stored),
  and returns counts (found, new, duplicates)
- After searching, redirect to /leads filtered to that search
- Show a banner if sample data was used

Keep the pipeline logic in src/lib/leads/search.ts, not inside the page.
Explain the flow from click to database.
```
Commits: `feat: add search page with keyword input`, `feat: add search pipeline with deduplication`

---

## Phase 5: AI classification

```
Add AI classification in src/lib/ai/.
- client.ts: Anthropic client from ANTHROPIC_API_KEY
- prompts.ts: a CLASSIFY prompt. The model gets the post text and returns JSON:
  { isLifeEvent, eventType, confidence, sensitive, reasoning }.
  Rules in the prompt: only genuine first-person life events count (the poster or their
  close family); jokes, news, fiction, ads, and figurative uses ("my car is my baby") are NONE;
  bereavement is always sensitive.
- classify.ts: call the model (model from CLASSIFY_MODEL), force structured JSON output,
  validate with Zod, save Analysis. On failure, save Analysis with failed=true.
- Run classification for new posts after each search, with limited concurrency (e.g. 5 at a time).
- Posts with isLifeEvent=false or confidence < 0.6 are hidden by default in the leads list.

Show me the prompt and explain each rule in it.
```
Commits: `feat: add Anthropic client and prompt module`, `feat: classify posts by life event`, `feat: run classification after search`

---

## Phase 6: AI drafts

```
Add draft generation.
- prompts.ts: a DRAFT prompt. Input: post text, author name, eventType, sensitive flag.
  Rules: 2–4 sentences, warm and specific to what they actually said, written as a public
  reply; no prices, no promises, no hard sell, no fake familiarity; at most a gentle,
  optional offer to help with "protecting the family" topics; for sensitive posts:
  condolences only, do NOT mention insurance at all.
- draft.ts: generate a draft (model from DRAFT_MODEL), save as Draft.
- Generate drafts only for posts that passed classification.
- A "Regenerate draft" action that creates a new Draft (keep history).

Show me a few example outputs from the sample data.
```
Commits: `feat: generate outreach drafts`, `feat: add regenerate draft action`

---

## Phase 7: Review queue

```
Build the review UI.
- /leads: a list of leads (post preview, source, author, event type badge, confidence,
  sensitive warning badge, status). Filters: status, event type, source, search,
  "show hidden/low-confidence". Sort by newest.
- /leads/[id]: original post (with link to open it), AI analysis + reasoning, the draft
  in an editable textarea, buttons: Approve, Reject, Regenerate.
  Sensitive posts show a clear warning before approving.
- Approve saves finalMessage + reviewedBy + reviewedAt and sets status APPROVED.
- After approval: "Copy message" and "Open post" buttons, and "Mark as contacted".
- There is NO send button anywhere. Add a small note in the UI: "Messages are never sent
  automatically. Copy it and reply yourself."
- Show "Approved by <email> at <time>" on reviewed leads.

Explain the status flow NEW → APPROVED/REJECTED → CONTACTED.
```
Commits: `feat: add leads list with filters`, `feat: add lead detail and review actions`, `feat: track reviewer and contacted status`

---

## Phase 8: Second source (Mastodon)

```
Add a Mastodon adapter in src/lib/sources/mastodon.ts that implements SourceAdapter,
using only Mastodon's official public API (e.g. hashtag timelines on a configurable
instance like mastodon.social). Convert keywords to hashtags where it makes sense.
Strip HTML from post content. Register it in index.ts and add it to the search page.

Show me that adding it only required this one file plus registration.
```
Commits: `feat: add Mastodon source adapter`

---

## Phase 9: Polish and tests

```
Polish the app:
- Loading, empty and error states everywhere
- Simple rate limiting on the search action (per user)
- A dashboard header on /leads: counts per status and per event type
- Tests (Vitest): source adapter mapping (with mocked responses), Zod parsing of AI output
  (valid + invalid), search deduplication logic
- Make sure `npm run build` and `npm run lint` pass with no errors

List anything that's still rough so I can decide what to fix.
```
Commits: `feat: add loading and error states`, `feat: add rate limiting to search`, `test: add tests for adapters and AI parsing`

---

## Phase 10: Deploy

```
Help me deploy:
- Neon Postgres database, run migrations and seed the demo user in production
- Vercel project: list every env var I must set
- Check that Bluesky search works from Vercel (app-password login). If it fails, the app
  must fall back to sample data with a visible banner, never crash.
- Update README: live link, demo login, features, architecture diagram (text), setup steps,
  decisions, and "what I'd build next"
```
Commits: `chore: configure production deployment`, `docs: complete README`

---

## After building: prepare for the live-change call

Ask Claude Code:
```
Pretend you're a senior developer reviewing this project in an interview. Ask me 10 questions
about the code and architecture, and suggest 5 small changes they might ask me to make live.
Don't give me the answers, I want to practice.
```
Then practice those changes yourself, without AI, before the call.
