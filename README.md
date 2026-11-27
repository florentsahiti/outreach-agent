# Social Listening Outreach Agent

A tool for a life-insurance sales team. It finds public posts about life events, like a new baby, a new home, losing a parent or starting a business, using official APIs only (Bluesky, Mastodon). AI classifies each post: is it a real event, which kind, how confident it is, and whether it's sensitive. For posts that pass, AI drafts a warm, human reply. A person reviews every draft: approve, edit or reject. Then they copy the message and post it themselves. **The app never sends anything automatically.**

## Tech stack

Next.js (App Router) · TypeScript · Tailwind CSS · shadcn/ui · Prisma + PostgreSQL (Neon) · Better Auth · Anthropic API · Zod · Vercel

## Getting started

Requirements: Node.js 20+ and npm.

1. Clone the repo and install dependencies:
   ```bash
   git clone https://github.com/florentsahiti/outreach-agent.git
   cd outreach-agent
   npm install
   ```
2. Copy the env example and fill in your values:
   ```bash
   cp .env.example .env
   ```
3. Start the dev server:
   ```bash
   npm run dev
   ```
4. Open http://localhost:3000.

## Scripts

| Command                | What it does                     |
| ---------------------- | -------------------------------- |
| `npm run dev`          | Start the dev server             |
| `npm run build`        | Production build                 |
| `npm run lint`         | Run ESLint                       |
| `npm run format`       | Format all files with Prettier   |
| `npm run format:check` | Check formatting without writing |
