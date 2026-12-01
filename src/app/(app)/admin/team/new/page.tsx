import type { Metadata } from "next";
import Link from "next/link";

import { MemberForm } from "@/components/admin/member-form";
import { Page, PageHeader, Panel } from "@/components/layout/page";

export const metadata: Metadata = { title: "Add member · Warmline" };

// /admin/team/new: the only way to get an account, since public sign-up is closed.
// Admins only: the admin layout checks the role, and createMemberAction checks it again.
export default function NewMemberPage() {
  return (
    <Page className="max-w-3xl">
      <nav aria-label="Breadcrumb" className="flex items-center gap-1.5 text-[13px]">
        <Link
          href="/admin/team"
          className="font-medium text-muted-foreground hover:text-foreground"
        >
          Team
        </Link>
        <span className="text-muted-foreground" aria-hidden="true">
          /
        </span>
        <span className="font-semibold">Add member</span>
      </nav>
      <PageHeader
        title="Add member"
        description="They log in with this email and the temporary password you set."
      />
      <Panel className="p-4 sm:p-5">
        <MemberForm />
      </Panel>
    </Page>
  );
}
