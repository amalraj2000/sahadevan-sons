import { requireAdminPage } from "@/lib/auth/session";
import { settingsRepo } from "@/lib/products";
import { SettingsForm } from "./SettingsForm";

export default async function SettingsPage() {
  await requireAdminPage("settings:write");
  return <div className="space-y-3"><h1 className="text-xl font-bold">Store settings</h1><SettingsForm s={await settingsRepo.getSettings()} /></div>;
}
