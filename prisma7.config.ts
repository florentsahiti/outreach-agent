// Config for the Prisma CLI (migrate, generate, studio). The running app does not use this file.
// The CLI doesn't load .env by itself, so dotenv does it here.
import "dotenv/config";
import { defineConfig, env } from "prisma/config";

export default defineConfig({
  schema: "prisma/schema.prisma",
  migrations: {
    path: "prisma/migrations",
    seed: "tsx prisma/seed.ts",
  },
  datasource: {
    // Migrations need a direct (non-pooled) connection. The app itself uses the pooled DATABASE_URL.
    url: env("DIRECT_URL"),
  },
});
