import { settingsRepo } from "@/lib/products";
import { getCustomer } from "@/lib/auth/customer";
import { listAddresses } from "@/lib/customers";
import { CheckoutClient } from "@/components/CheckoutClient";

export const dynamic = "force-dynamic";
export const metadata = { title: "Your cart — Sahadevan & Sons" };

export default async function CheckoutPage() {
  const [s, me] = await Promise.all([settingsRepo.getSettings(), getCustomer()]);
  const addresses = me ? await listAddresses(me.id) : [];
  return (
    <CheckoutClient
      store={{ name: s.storeName, symbol: s.currencySymbol, deliveryChargePaise: s.deliveryChargePaise, minimumOrderPaise: s.minimumOrderPaise, deliveryInstructions: s.deliveryInstructions }}
      customer={me ? { name: me.name, phone: me.phone } : null}
      addresses={addresses}
    />
  );
}
