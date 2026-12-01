# Warmline: social listening outreach for insurance teams

Warmline helps a life-insurance sales team find people who are going through a big life event,
like a new baby, a new home, losing a parent or starting a business, and reach out with a
thoughtful, human message.

It searches **public posts through official APIs only** (Bluesky and Mastodon). AI decides which
posts are real life events and drafts a reply for each one. **A person reviews every draft, and
the app never sends anything by itself.** The reviewer copies the message and posts it from
their own account.

> **Live demo:** [outreach-agent-brown.vercel.app](https://outreach-agent-brown.vercel.app) (login details are shared privately)

## How it works

```
 Search            Find               Analyze (AI)              Review (human)            Follow up
 ──────            ────               ────────────              ──────────────            ─────────
 keywords or  ──►  Bluesky +     ──►  1. Is it a life event? ──►  Approve / edit /    ──►  Contacted
 hashtags          Mastodon           2. Which one, how sure?     reject the draft          → Replied
                   (official APIs)    3. Is it sensitive?         Copy & open post          → Won / Not interested
                                      4. Draft a reply            (the person posts it)
```

1. **Search.** A team member enters keywords or hashtags, such as `expecting our first` or
   `#newhomeowner`, and picks the sources.
2. **Find.** Each source fetches recent public posts. Duplicates and posts older than 30 days
   are dropped, and posts already stored are skipped.
3. **Analyze.** The results page opens after a few seconds. The AI then works in the
   background, and the page shows its progress:
   - A small, fast model **classifies** each post: event type, confidence (0–1), whether it's
     sensitive (bereavement, illness or hardship), and a one-line reason.
   - Only posts that are a real life event with confidence of at least 0.6 become leads.
   - A stronger model **drafts** a short, warm reply for each lead. Sensitive posts get
     condolences or support only, never a mention of insurance.
4. **Review.** The reviewer reads the post and the draft, then **approves** it (editing it if
   needed), **regenerates** it or **rejects** it. Keyboard shortcuts make this quick: A, R, G,
   C, J and K, with `?` to list them.
5. **Reach out manually.** "Copy & open post" copies the approved message and opens the
   original post on Bluesky or Mastodon. The reviewer pastes it and posts it themselves.
6. **Track the outcome.** Contacted → Replied → Won or Not interested. If an author was
   already contacted, the lead shows a **"Contacted before"** warning so nobody messages the same
   person twice.

Every status change records **who** did it and **when**, and recent changes can be undone
within 60 seconds.

## Features

- **Team accounts.** There is no public sign-up. An admin creates, edits, deactivates and resets
  passwords for team members.
- **Admin dashboard.** Per-person numbers (searches, leads found, approved, rejected, contacted,
  replied, won, last active) for the last 7 or 30 days or all time, plus an activity log for each person.
- **Lead list.** Filter by status, event, source and text, optionally show the posts the AI hid, with pagination.
- **Review page.** A queue of the next leads, an AI-written reason for each classification, a
  confidence score, a sensitive badge and an audit trail.
- **Instant feedback.** Status buttons update the screen immediately and confirm with the server
  in the background, with spinners and toasts that offer Undo.
- **Fallbacks.** If a source API fails, the search continues with the other sources, and the
  page says which one failed. If every source fails, or `DEMO_MODE=true`, built-in sample posts
  are used. If an AI answer fails validation, the post is marked "analysis failed" instead of
  crashing the app.
- **Cost guard.** Each person can run at most 5 searches every 10 minutes.
- **Light and dark theme.**

## Hard rules

These are built into the design, not just promised:

| Rule                            | How it's enforced                                                                                                                                                     |
| ------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Public data, official APIs only | Bluesky uses `@atproto/api` (`app.bsky.feed.searchPosts`). Mastodon uses its public hashtag timeline API. No scraping, no headless browsers, no unofficial endpoints. |
| Nothing is sent automatically   | There is no send, post or DM code at all. The only outbound actions are **Copy message** and **Open original post**.                                                  |
| A human approves every message  | Drafts start as `NEW`. Only a signed-in person can approve, and their user id and the time are saved.                                                                 |
| Secrets stay on the server      | API keys are read only in server code. `.env` is gitignored, and `.env.example` lists every variable.                                                                 |

## Why not Facebook or Instagram?

They were considered and left out on purpose, because there is no compliant way to search them
for this use case:

- **Facebook:** the Graph API removed public post search in 2018, after the Cambridge Analytica
  scandal. An app can only read posts from Pages and Groups it manages. CrowdTangle was shut down
  in 2024, and its replacement, the Meta Content Library, is only for approved academic and
  non-profit researchers and doesn't allow commercial use.
- **Instagram:** the Instagram Graph API has a **Hashtag Search** endpoint. It requires:
  - an Instagram Business or Creator account linked to a Facebook Page;
  - a Meta app that has passed App Review.

  Its limits:
  - it searches hashtags only, not free text;
  - it allows 30 unique hashtags per account every 7 days;
  - it only returns recent posts;
  - its results don't identify the author, so there is no one to follow up with.

  Meta's platform terms also restrict using this data for unsolicited commercial outreach.

- **Scraping either site** would break both Meta's terms and this project's hard rule.

Bluesky and Mastodon offer open, official, documented search APIs, so they were the right
choice. If Instagram ever becomes viable, it's one new file. See
[Adding a data source](#adding-a-data-source).

## Tech stack

| Area       | Choice                                           | Why                                                                                   |
| ---------- | ------------------------------------------------ | ------------------------------------------------------------------------------------- |
| Framework  | Next.js 16 (App Router) + TypeScript (strict)    | Server components and server actions keep API keys on the server. One deployable app. |
| UI         | Tailwind CSS v4, shadcn/ui, lucide icons, sonner | Accessible components the project owns, with no heavy UI framework.                   |
| Database   | PostgreSQL on Neon + Prisma 7                    | Typed queries and versioned migrations. Neon branches give a separate dev database.   |
| Auth       | Better Auth (email + password, admin plugin)     | Sessions, password hashing, roles and banning out of the box.                         |
| AI         | OpenAI Responses API with structured outputs     | The model must return JSON that matches a schema, and Zod validates it again.         |
| Validation | Zod                                              | One schema checks form input, URL parameters and AI output.                           |
| Sources    | `@atproto/api` (Bluesky), `fetch` (Mastodon)     | The official clients and APIs.                                                        |
| Tests      | Vitest                                           | Fast unit tests, with no browser needed.                                              |
| Hosting    | Vercel                                           | Native Next.js support, including `after()` for background work.                      |

**Deliberately not used:** LangChain, agent frameworks, queues, microservices or Redis. The
pipeline is two plain AI calls per post, so plain code is easier to read, test and change.

## Getting started

Requirements: **Node.js 20+**, npm, a PostgreSQL database (a free Neon project works) and an
OpenAI API key. A Bluesky account is optional: without one, set `DEMO_MODE=true` or search
Mastodon only.

1. Clone the repo and install dependencies (this also generates the Prisma client):
   ```bash
   git clone https://github.com/florentsahiti/outreach-agent.git
   cd outreach-agent
   npm install
   ```
2. Copy the env example and fill in your values. Each variable is explained below.
   ```bash
   cp .env.example .env
   ```
3. Create the database tables:
   ```bash
   npm run db:migrate
   ```
4. Create the demo user (`demo@example.com`, with the password from `DEMO_PASSWORD`) and make
   an admin. `admin:promote` makes the account in `ADMIN_EMAIL` an admin, and that account must
   already exist. Use `demo@example.com` to make the demo user the admin.
   ```bash
   npm run db:seed
   npm run admin:promote
   ```
5. Start the dev server and open http://localhost:3000:
   ```bash
   npm run dev
   ```

An admin can then add team members from **Team → Add member**.

### Environment variables

| Variable                                 | What it is                                                                          |
| ---------------------------------------- | ----------------------------------------------------------------------------------- |
| `DATABASE_URL`                           | Pooled Postgres connection string, used by the app                                  |
| `DIRECT_URL`                             | Direct (non-pooled) connection string, used by Prisma migrations                    |
| `BETTER_AUTH_SECRET`                     | A long random string that signs sessions                                            |
| `BETTER_AUTH_URL`                        | The app's own URL (`http://localhost:3000` locally)                                 |
| `OPENAI_API_KEY`                         | OpenAI key, used only on the server                                                 |
| `CLASSIFY_MODEL`                         | A small, fast model for classifying posts                                           |
| `DRAFT_MODEL`                            | A stronger model for writing drafts                                                 |
| `BLUESKY_HANDLE`, `BLUESKY_APP_PASSWORD` | A Bluesky **app password**, not the account password (Bluesky search needs a login) |
| `MASTODON_INSTANCE`                      | The Mastodon server to read public hashtag timelines from (no key needed)           |
| `DEMO_MODE`                              | `true` skips the real APIs and uses built-in sample posts                           |
| `DEMO_PASSWORD`                          | Password for the seeded demo user (at least 8 characters)                           |
| `ADMIN_EMAIL`                            | The account that `npm run admin:promote` makes an admin                             |

## Scripts

| Command                                  | What it does                                        |
| ---------------------------------------- | --------------------------------------------------- |
| `npm run dev`                            | Start the dev server                                |
| `npm run build` / `npm start`            | Production build, then serve it                     |
| `npm test`                               | Run the unit tests (Vitest)                         |
| `npm run lint`                           | ESLint                                              |
| `npm run format` / `format:check`        | Prettier: write or check formatting                 |
| `npm run db:migrate`                     | Create and apply a migration (development)          |
| `npm run db:deploy`                      | Apply existing migrations (production)              |
| `npm run db:seed`                        | Create the demo user                                |
| `npm run db:studio`                      | Browse the database in Prisma Studio                |
| `npm run admin:promote`                  | Make `ADMIN_EMAIL` an admin                         |
| `npm run test:bluesky` / `test:mastodon` | Try a live source search from the terminal          |
| `npm run test:classify` / `test:draft`   | Try the AI on sample posts from the terminal        |
| `npm run ai:reclassify` / `ai:draft`     | Re-run classification, or draft any missing replies |

## Project structure

```
src/
  app/
    (auth)/login            # sign-in page (no public sign-up)
    (app)/search            # search form + background analysis start
    (app)/leads             # lead list, filters, dashboard tabs
    (app)/leads/[id]        # review page: post, AI analysis, draft, actions
    (app)/admin/team        # admin: team dashboard, members, activity
    api/auth                # Better Auth route handler
  lib/
    sources/                # one adapter per data source + sample data + registry
    ai/                     # OpenAI client, prompts (all in prompts.ts), classify, draft
    leads/                  # search pipeline, review/status rules, queries, filters
    admin/                  # team statistics
    validation/             # Zod schemas for forms and URL params
    auth.ts, session.ts     # Better Auth config, current user / admin checks
  components/               # UI, grouped by area (leads, search, admin, layout, ui)
prisma/                     # schema, migrations, seed
scripts/                    # admin promotion, live API and AI test scripts
tests/                      # Vitest unit tests
```

### Design decisions

- **Two-step search.** `startSearch` fetches and saves the posts in a few seconds. Then
  `analyzeSearch` runs after the response, using Next.js `after()`. It can safely run again: it
  only classifies posts with no analysis and only drafts leads with no draft, which is what
  makes the **Retry analysis** button safe.
- **Two models.** Classification runs once per post, so it uses a cheap, fast model. Drafting
  only runs for real leads that a person will read, so it uses a stronger one. Both model names
  come from env vars.
- **Prompts in one file.** All prompts live in `src/lib/ai/prompts.ts`, so the tone can be
  changed without touching the code.
- **Validate AI output twice.** Structured outputs constrain the model, and Zod checks the
  result again. A post whose answer fails is marked "analysis failed" and the rest continue.
- **Status rules in one place.** `ALLOWED_TRANSITIONS` in `src/lib/leads/review.ts` defines the
  allowed status changes: NEW → APPROVED or REJECTED → CONTACTED → REPLIED → WON or LOST. Each
  update checks the current status in the database, so two reviewers can't overwrite each other.
- **Auth checked where the data is read.** Every page component that loads data checks the
  session itself, not just the layout, because Next.js renders layouts and pages in parallel.

## Adding a data source

1. Create `src/lib/sources/<name>.ts` that implements the `SourceAdapter` interface from
   `src/lib/sources/types.ts`. It returns `RawPost[]` for the given keywords.
2. Register it in `src/lib/sources/index.ts`.
3. Add any keys to `.env.example`.

Nothing else changes: deduplication, AI analysis, review and the dashboards work for every source.

## Testing

```bash
npm test
```

There are 108 unit tests covering:

- source adapters (Bluesky and Mastodon response mapping);
- AI output parsing and the "analysis failed" fallback;
- post filters (deduplication and age);
- review status transitions and undo;
- the rate limit;
- the reply sign-off;
- admin team statistics;
- URL and form validation.

The tests don't call real APIs or the database.

## Known limitations and next steps

- **Sources.** Only Bluesky and Mastodon. Mastodon searches one server's public hashtag
  timeline, and federated full-text search isn't available.
- **Background analysis on Vercel.** It runs within the function's time limit. For much larger
  searches, a real job queue would be the next step.
- **English-focused prompts.** Posts in other languages may be classified less accurately.
- **No auto-refresh of old leads.** Nothing re-checks old leads, for example to see whether a
  post was deleted.

Possible next steps:

- saved searches that run on a schedule;
- a per-team tone and style guide fed into the draft prompt;
- CSV export for the CRM;
- a measured evaluation set for classification accuracy.
