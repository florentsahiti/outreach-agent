# Social Listening Outreach Agent

## What this app does
A tool for a life-insurance sales team. A logged-in user enters keywords or hashtags
(e.g. "expecting our first", "#newhomeowner"). The app:
1. **Finds** public posts about life events (new baby, buying a house, losing a parent,
   starting a business) using official APIs only.
2. **Classifies** each post with AI: is it a real life event, which one, how confident,
   is it sensitive (e.g. bereavement)?
3. **Drafts** a thoughtful, human reply for each relevant post.
4. A **human reviews** every draft: approve, edit, or reject. Then they copy the message
   and post it themselves.

## Hard rules (never break these)
- **Only public data via official APIs.** No scraping, no unofficial endpoints,
  no headless browsers, no reddit.com/.json tricks.
- **Nothing is ever sent automatically.** The app has NO send/post/DM feature.
  The only outbound actions are "Copy message" and "Open original post".
- Never commit secrets. All keys live in `.env` (gitignored); keep `.env.example` updated.

## Tech stack
- Next.js (App Router) + TypeScript (strict)
- Tailwind CSS + shadcn/ui
- Prisma + PostgreSQL (Neon in production)
- Better Auth (email + password) for user accounts
- OpenAI SDK (`openai`, Responses API + structured outputs) for classification and drafting
- Zod for validating inputs and AI output
- `@atproto/api` for Bluesky
- Deployed on Vercel

## Architecture
```
src/
  app/                    # routes and pages (App Router)
    (auth)/login, signup
    (app)/search, leads, leads/[id]
    api/                  # route handlers
  lib/
    db.ts                 # Prisma client singleton
    auth.ts               # Better Auth config
    sources/
      types.ts            # SourceAdapter interface + RawPost type
      bluesky.ts
      mastodon.ts
      sample.ts           # seeded demo data, used when APIs fail or in demo mode
      index.ts            # registry of adapters
    ai/
      client.ts           # OpenAI client
      prompts.ts          # ALL prompts live here, nowhere else
      classify.ts
      draft.ts
    leads/                # business logic (search pipeline, status changes)
  components/
prisma/
  schema.prisma
  seed.ts
```

## Conventions
- Keep it simple. No LangChain, no agent frameworks, no microservices, no queues.
- Each data source implements `SourceAdapter`; adding a source = one new file + register it.
- All AI prompts live in `src/lib/ai/prompts.ts` so they're easy to change live.
- AI model names come from env vars (`CLASSIFY_MODEL`, `DRAFT_MODEL`).
- Validate every AI response with Zod; if it fails, mark the post as "analysis failed"
  instead of crashing.
- Server-side code only touches API keys. Never expose keys to the client.
- Every status change records `reviewedById` and `reviewedAt` (who approved what).
- Small, focused files. Clear names. Comments only where the "why" isn't obvious.
- UI style: follow the `minimalist-ui` skill (`.claude/skills/minimalist-skill`) on top of shadcn/ui.
- Dev database: a Neon dev branch (DATABASE_URL in `.env`).

## How to work with me (the developer)
- I must be able to explain and change every line. Before writing code, give a short plan.
- After writing code, explain each new/changed file in plain words.
- Don't add libraries without telling me why.
- Don't run `git commit`, `git push` or `git merge`. I commit, push and merge myself after reviewing.
- Every phase or fix gets its own branch (`feature/`, `fix/`, `hotfix/`, `chore/`, `docs/`, `test/`), never work on `main` directly.
  Follow the `branch-workflow` skill at the start and end of each phase.
