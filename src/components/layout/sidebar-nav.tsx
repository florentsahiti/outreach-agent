import { MainNav } from "@/components/layout/main-nav";
import { countNewLeads } from "@/lib/leads/queries";
import { isAdmin } from "@/lib/roles";
import { getCurrentUser } from "@/lib/session";

// Server half of the sidebar links: reads the "new leads" count and the user's role, then hands
// them to the client MainNav (which needs the browser's current path for the highlight).
export async function SidebarNav() {
  const user = await getCurrentUser(); // only logged-in users see team numbers
  const newLeads = await countNewLeads();
  return <MainNav counts={{ "/leads": newLeads }} isAdmin={isAdmin(user.role)} />;
}
