// Makes the account in ADMIN_EMAIL an admin. Run: npm run admin:promote
// Needed once per database (local, then production), because nobody can sign up as admin and
// only an admin can give the admin role. Safe to run again.
import "dotenv/config";

import { db } from "../src/lib/db";
import { ROLES } from "../src/lib/roles";

async function main() {
  const email = process.env.ADMIN_EMAIL?.trim().toLowerCase();
  if (!email) throw new Error("Set ADMIN_EMAIL in .env first.");

  const user = await db.user.findUnique({ where: { email } });
  if (!user) {
    throw new Error(
      `No account for ${email}. Create it first (npm run db:seed creates the demo one).`,
    );
  }

  await db.user.update({
    where: { id: user.id },
    // Also re-activates the account, in case it was deactivated.
    data: { role: ROLES.ADMIN, banned: false, banReason: null, banExpires: null },
  });
  console.log(`${email} is now an admin.`);
}

main()
  .catch((error) => {
    console.error(error instanceof Error ? error.message : error);
    process.exit(1);
  })
  .finally(() => db.$disconnect());
