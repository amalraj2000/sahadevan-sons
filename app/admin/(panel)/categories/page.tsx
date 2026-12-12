import { requireAdminPage } from "@/lib/auth/session";
import { catalog } from "@/lib/products";
import { CategoryManager } from "./CategoryManager";

export default async function CategoriesPage() {
  await requireAdminPage();
  return <CategoryManager categories={await catalog.listCategories()} />;
}
