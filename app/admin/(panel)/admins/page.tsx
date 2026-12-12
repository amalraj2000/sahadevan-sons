import { requireAdminPage } from "@/lib/auth/session";
import { listAdmins } from "@/lib/admins";
import { AdminsManager } from "./AdminsManager";

export default async function AdminsPage() {
  const me = await requireAdminPage("admins:manage");
  return <AdminsManager admins={await listAdmins()} meId={me.id} />;
}
