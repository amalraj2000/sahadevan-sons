import { catalog, settingsRepo } from "@/lib/products";
import { getCustomer } from "@/lib/auth/customer";
import { Storefront } from "@/components/Storefront";

export const dynamic = "force-dynamic";

export default async function Home() {
  const [categories, products, settings, me] = await Promise.all([catalog.listPublicCategories(), catalog.listPublicProducts(), settingsRepo.getSettings(), getCustomer()]);
  return (
    <Storefront
      categories={categories}
      products={products}
      store={{ name: settings.storeName, area: settings.deliveryArea, phone: settings.contactPhone, address: settings.address, symbol: settings.currencySymbol }}
      customer={me ? { name: me.name, phone: me.phone } : null}
    />
  );
}
