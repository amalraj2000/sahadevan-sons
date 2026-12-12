import { settingsRepo } from "@/lib/products";
import { CheckoutClient } from "@/components/CheckoutClient";

export const dynamic = "force-dynamic";
export const metadata = { title: "Your cart — Sahadevan & Sons" };

export default async function CheckoutPage() {
  const s = await settingsRepo.getSettings();
  return (
    <CheckoutClient
      store={{ name: s.storeName, symbol: s.currencySymbol, deliveryChargePaise: s.deliveryChargePaise, minimumOrderPaise: s.minimumOrderPaise, deliveryInstructions: s.deliveryInstructions, phone: s.contactPhone }}
    />
  );
}
