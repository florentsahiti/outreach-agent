import { MainNav } from "@/components/layout/main-nav";
import { countNewLeads } from "@/lib/leads/queries";
import { getCurrentUser } from "@/lib/session";

// Server half of the sidebar links: reads the "new leads" count, then hands it to the client
// MainNav (which needs the browser's current path for the highlight).
export async function SidebarNav() {
  await getCurrentUser(); // only logged-in users see team numbers
  const newLeads = await countNewLeads();
  return <MainNav counts={{ "/leads": newLeads }} />;
}
