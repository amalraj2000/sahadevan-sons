import { requireAdminPage } from "@/lib/auth/session";
import { catalog } from "@/lib/products";
import { CategoryManager } from "./CategoryManager";
import { PAGE_SIZE, Pagination, parsePage } from "@/components/admin/Pagination";

export default async function CategoriesPage({ searchParams }: { searchParams: Promise<{ page?: string }> }) {
  await requireAdminPage();
  const sp = await searchParams;
  const all = await catalog.listCategories();
  const page = Math.min(parsePage(sp.page), Math.max(1, Math.ceil(all.length / PAGE_SIZE)));
  const rows = all.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE);
  return (
    <div className="space-y-3">
      <CategoryManager categories={rows} allCategories={all} />
      <Pagination page={page} total={all.length} basePath="/admin/categories" />
    </div>
  );
}
