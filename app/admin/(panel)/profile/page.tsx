import { requireAdminPage } from "@/lib/auth/session";
import { ProfileForms } from "./ProfileForms";

export default async function ProfilePage() {
  const me = await requireAdminPage();
  return <div className="space-y-3"><h1 className="text-xl font-bold">My profile</h1><ProfileForms name={me.name} email={me.email} role={me.role} /></div>;
}
