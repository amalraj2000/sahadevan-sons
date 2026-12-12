import { requireAdminPage } from "@/lib/auth/session";
import { catalog } from "@/lib/products";
import { ProductForm } from "../ProductForm";
import Link from "next/link";

export default async function NewProduct() {
  await requireAdminPage();
  const categories = await catalog.listCategories();
  return (
    <div className="space-y-3">
      <h1 className="text-xl font-bold">Add product</h1>
      {categories.length === 0 ? <p className="card p-4 text-sm">Create a <Link href="/admin/categories" className="font-semibold text-brand underline">category</Link> first.</p> : <ProductForm categories={categories} />}
    </div>
  );
}
