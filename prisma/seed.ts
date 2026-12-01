// Creates the demo user so reviewers can log in. Run with: npm run db:seed
// Safe to run more than once: it skips the user if it already exists.
import "dotenv/config";

import { auth } from "../src/lib/auth";
import { db } from "../src/lib/db";

const DEMO_EMAIL = "demo@example.com";

async function main() {
  const password = process.env.DEMO_PASSWORD;
  if (!password || password.length < 8) {
    throw new Error("Set DEMO_PASSWORD (at least 8 characters) in .env before seeding.");
  }

  const existing = await db.user.findUnique({ where: { email: DEMO_EMAIL } });
  if (existing) {
    console.log(`Demo user ${DEMO_EMAIL} already exists, skipping.`);
    return;
  }

  // Go through Better Auth (not db.user.create) so the password is hashed and the matching
  // Account row is created. Public sign-up is off, so this uses the admin plugin's createUser,
  // which a server script may call without a session. It becomes a worker; to make someone an
  // admin, set ADMIN_EMAIL and run npm run admin:promote.
  await auth.api.createUser({
    body: { email: DEMO_EMAIL, password, name: "Demo Reviewer" },
  });
  console.log(`Created demo user ${DEMO_EMAIL}.`);
}

main()
  .catch((error) => {
    console.error(error);
    process.exit(1);
  })
  .finally(() => db.$disconnect());
