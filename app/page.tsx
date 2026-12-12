import { catalog, settingsRepo } from "@/lib/products";
import { Storefront } from "@/components/Storefront";

export const dynamic = "force-dynamic";

export default async function Home() {
  const [categories, products, settings] = await Promise.all([catalog.listPublicCategories(), catalog.listPublicProducts(), settingsRepo.getSettings()]);
  return (
    <Storefront
      categories={categories}
      products={products}
      store={{ name: settings.storeName, area: settings.deliveryArea, phone: settings.contactPhone, symbol: settings.currencySymbol }}
    />
  );
}
