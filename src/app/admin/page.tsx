import { redirect } from "next/navigation";
import { AdminPortalClient } from "@/components/admin/AdminPortalClient";
import { getAdminSession } from "@/lib/auth";

export const dynamic = "force-dynamic";

export default async function AdminPage() {
  const session = await getAdminSession();
  if (!session) {
    redirect("/admin/login");
  }
  return <AdminPortalClient session={session} />;
}
